import { useEffect, useState } from 'react';
import {
  fetchCases,
  fetchReviewRun,
  startReviewRun,
  submitDecision,
  uploadCase,
} from './api';
import type {
  AutonomyMode,
  OnboardingCase,
  RecommendationOutcome,
  ReviewRun,
} from './types';

function statusPill(status: ReviewRun['status']) {
  if (status === 'Completed') return 'ok';
  if (status === 'Failed') return 'danger';
  if (status === 'AwaitingHuman') return 'warn';
  return '';
}

function outcomePill(outcome: RecommendationOutcome) {
  if (outcome === 'Approve') return 'ok';
  if (outcome === 'Reject') return 'danger';
  return 'warn';
}

export default function App() {
  const [cases, setCases] = useState<OnboardingCase[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [autonomyMode, setAutonomyMode] = useState<AutonomyMode>(
    'human_approval_required',
  );
  const [run, setRun] = useState<ReviewRun | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [decisionOutcome, setDecisionOutcome] =
    useState<RecommendationOutcome>('Approve');
  const [overrideReason, setOverrideReason] = useState('');

  const selected = cases.find((c) => c.id === selectedId) ?? null;

  async function refreshCases(preferId?: string) {
    const { cases: next } = await fetchCases();
    setCases(next);
    setSelectedId((prev) => preferId ?? prev ?? next[0]?.id ?? null);
  }

  useEffect(() => {
    refreshCases().catch((err: Error) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!run || (run.status !== 'Running' && run.status !== 'Pending')) return;
    const id = window.setInterval(() => {
      fetchReviewRun(run.id)
        .then(({ reviewRun }) => setRun(reviewRun))
        .catch((err: Error) => setError(err.message));
    }, 1000);
    return () => window.clearInterval(id);
  }, [run]);

  useEffect(() => {
    if (run?.recommendation) {
      setDecisionOutcome(run.recommendation.outcome);
    }
  }, [run?.id, run?.recommendation?.outcome]);

  async function onStartReview() {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      const { reviewRun } = await startReviewRun(selected.id, autonomyMode);
      setRun(reviewRun);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function onDecide() {
    if (!run) return;
    setBusy(true);
    setError(null);
    try {
      const needsReason =
        run.recommendation && decisionOutcome !== run.recommendation.outcome;
      const { reviewRun } = await submitDecision(
        run.id,
        decisionOutcome,
        needsReason ? overrideReason : undefined,
      );
      setRun(reviewRun);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function onUpload(file: File | null) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const text = await file.text();
      const json = JSON.parse(text) as {
        title?: string;
        packet?: unknown;
      } & Record<string, unknown>;
      const packet = (json.packet ?? json) as Parameters<typeof uploadCase>[1];
      const title =
        typeof json.title === 'string' ? json.title : `Uploaded: ${file.name}`;
      const { case: created } = await uploadCase(title, packet);
      await refreshCases(created.id);
      setRun(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="brand-bar">
        <div>
          <h1>Onboarding Case Reviewer</h1>
          <p>
            Multi-agent review of synthetic banking onboarding packets —
            structured findings, policy-backed recommendations, human-gated
            decisions. No real customer data.
          </p>
        </div>
      </header>

      {error ? <p className="error">{error}</p> : null}

      <div className="layout">
        <section className="panel">
          <h2>Onboarding cases</h2>
          <div className="case-list">
            {cases.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`case-item${c.id === selectedId ? ' active' : ''}`}
                onClick={() => {
                  setSelectedId(c.id);
                  setRun(null);
                  setError(null);
                }}
              >
                <strong>{c.title}</strong>
                <span>
                  {c.packet.customerProfile.fullName} ·{' '}
                  {c.packet.customerProfile.customerType}
                  {c.personaKey ? ` · ${c.personaKey}` : ''}
                </span>
              </button>
            ))}
          </div>

          <div className="controls">
            <label>
              Autonomy mode
              <select
                value={autonomyMode}
                onChange={(e) =>
                  setAutonomyMode(e.target.value as AutonomyMode)
                }
              >
                <option value="human_approval_required">
                  Human approval required
                </option>
                <option value="human_review_on_exception">
                  Human review on exception
                </option>
              </select>
            </label>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!selected || busy}
              onClick={onStartReview}
            >
              Start review run
            </button>
          </div>

          <div className="upload-box">
            <label>
              Upload synthetic case JSON
              <input
                type="file"
                accept="application/json,.json"
                onChange={(e) => onUpload(e.target.files?.[0] ?? null)}
              />
            </label>
            <p className="muted">
              Expects a CasePacket, or {'{ title, packet }'}. Sample file in{' '}
              <code>samples/</code>.
            </p>
          </div>

          {selected ? (
            <div className="stack" style={{ marginTop: '1rem' }}>
              <div className="block">
                <h3>Case packet</h3>
                <div className="packet-grid">
                  <pre>{JSON.stringify(selected.packet.customerProfile, null, 2)}</pre>
                  <pre>{JSON.stringify(selected.packet.identity, null, 2)}</pre>
                  <pre>{JSON.stringify(selected.packet.address, null, 2)}</pre>
                  <pre>{JSON.stringify(selected.packet.riskIndicators, null, 2)}</pre>
                </div>
              </div>
            </div>
          ) : null}
        </section>

        <section className="panel">
          <h2>Review run</h2>
          {!run ? (
            <p className="muted">
              Select a case and start a review to see the execution trace, agent
              findings, recommendation, and decision.
            </p>
          ) : (
            <div className="stack">
              <div>
                <span className={`pill ${statusPill(run.status)}`}>
                  {run.status}
                </span>{' '}
                <span className="muted">· {run.autonomyMode}</span>
                {run.exception ? (
                  <>
                    {' '}
                    <span className="pill warn">Exception</span>
                  </>
                ) : null}
              </div>

              {run.recommendation ? (
                <div className="block">
                  <h3>
                    Recommendation{' '}
                    <span
                      className={`pill ${outcomePill(run.recommendation.outcome)}`}
                    >
                      {run.recommendation.outcome}
                    </span>
                  </h3>
                  <p>{run.recommendation.basis}</p>
                  <p className="muted">
                    Policy: {run.recommendation.policyCodes.join(', ')}
                  </p>
                </div>
              ) : null}

              {run.decision ? (
                <div className="block">
                  <h3>
                    Decision{' '}
                    <span className={`pill ${outcomePill(run.decision.outcome)}`}>
                      {run.decision.outcome}
                    </span>
                  </h3>
                  <p className="muted">
                    Actor: {run.decision.actor} · {run.decision.decidedAt}
                    {run.decision.overrideReason
                      ? ` · Override: ${run.decision.overrideReason}`
                      : ''}
                  </p>
                </div>
              ) : null}

              {run.status === 'AwaitingHuman' ? (
                <div className="block">
                  <h3>Human decision</h3>
                  <div className="controls">
                    <label>
                      Outcome
                      <select
                        value={decisionOutcome}
                        onChange={(e) =>
                          setDecisionOutcome(
                            e.target.value as RecommendationOutcome,
                          )
                        }
                      >
                        <option value="Approve">Approve</option>
                        <option value="Reject">Reject</option>
                        <option value="Refer">Refer</option>
                      </select>
                    </label>
                    {run.recommendation &&
                    decisionOutcome !== run.recommendation.outcome ? (
                      <label>
                        Override reason
                        <input
                          type="text"
                          value={overrideReason}
                          onChange={(e) => setOverrideReason(e.target.value)}
                          placeholder="Required for overrides"
                        />
                      </label>
                    ) : null}
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={busy}
                      onClick={onDecide}
                    >
                      Submit decision
                    </button>
                  </div>
                </div>
              ) : null}

              <div className="block">
                <h3>Agent findings</h3>
                {run.findings.map((f) => (
                  <div className="finding" key={f.agent}>
                    <h3>
                      {f.agent}{' '}
                      <span
                        className={`pill ${f.status === 'degraded' ? 'danger' : 'ok'}`}
                      >
                        {f.status}
                      </span>
                    </h3>
                    <p>{f.summary}</p>
                    {f.issues.length ? (
                      <ul>
                        {f.issues.map((i) => (
                          <li key={`${i.code}-${i.message}`}>
                            [{i.severity}] {i.message}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    <pre>{JSON.stringify(f.signals, null, 2)}</pre>
                  </div>
                ))}
              </div>

              <div className="block">
                <h3>Eligible actions (not executed)</h3>
                <ul>
                  {run.eligibleActions.map((a) => (
                    <li key={a.code}>
                      <strong>{a.code}</strong> — {a.description}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="block">
                <h3>Execution trace</h3>
                <div className="trace">
                  {run.trace.map((t, idx) => (
                    <div className="trace-item" key={`${t.at}-${t.type}-${idx}`}>
                      <time>{t.at}</time>
                      <strong>{t.type}</strong>
                      {t.agent ? ` · ${t.agent}` : ''}: {t.message}
                    </div>
                  ))}
                </div>
              </div>

              {run.errorMessage ? (
                <p className="error">{run.errorMessage}</p>
              ) : null}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
