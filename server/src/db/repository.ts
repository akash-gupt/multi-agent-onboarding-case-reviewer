import { randomUUID } from 'node:crypto';
import { getDb } from './index.js';
import { eligibleActionsFor } from '../domain/recommendationPolicy.js';
import {
  AnalystFinding,
  AutonomyMode,
  CasePacket,
  CasePacketSchema,
  Decision,
  EligibleAction,
  Recommendation,
  RecommendationOutcome,
  ReviewRunStatus,
  TraceEvent,
} from '../domain/types.js';
import { ReviewRunResult } from '../orchestrator/orchestrator.js';

export type CaseRow = {
  id: string;
  title: string;
  personaKey: string | null;
  packet: CasePacket;
  createdAt: string;
};

export type ReviewRunRow = {
  id: string;
  caseId: string;
  autonomyMode: AutonomyMode;
  status: ReviewRunStatus;
  packetSnapshot: CasePacket;
  findings: AnalystFinding[];
  recommendation: Recommendation | null;
  decision: Decision | null;
  exception: boolean;
  exceptionReasons: string[];
  eligibleActions: EligibleAction[];
  trace: TraceEvent[];
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
};

function parseJson<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function listCases(): CaseRow[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, title, persona_key as personaKey, packet_json as packetJson, created_at as createdAt
       FROM onboarding_cases ORDER BY created_at ASC`,
    )
    .all() as {
    id: string;
    title: string;
    personaKey: string | null;
    packetJson: string;
    createdAt: string;
  }[];

  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    personaKey: r.personaKey,
    packet: CasePacketSchema.parse(JSON.parse(r.packetJson)),
    createdAt: r.createdAt,
  }));
}

export function getCase(id: string): CaseRow | null {
  const db = getDb();
  const r = db
    .prepare(
      `SELECT id, title, persona_key as personaKey, packet_json as packetJson, created_at as createdAt
       FROM onboarding_cases WHERE id = ?`,
    )
    .get(id) as
    | {
        id: string;
        title: string;
        personaKey: string | null;
        packetJson: string;
        createdAt: string;
      }
    | undefined;

  if (!r) return null;
  return {
    id: r.id,
    title: r.title,
    personaKey: r.personaKey,
    packet: CasePacketSchema.parse(JSON.parse(r.packetJson)),
    createdAt: r.createdAt,
  };
}

export function createCaseFromUpload(
  title: string,
  packet: CasePacket,
): CaseRow {
  const db = getDb();
  const id = `case-upload-${randomUUID()}`;
  const createdAt = new Date().toISOString();
  db.prepare(
    `INSERT INTO onboarding_cases (id, title, persona_key, packet_json, created_at)
     VALUES (?, ?, NULL, ?, ?)`,
  ).run(id, title, JSON.stringify(packet), createdAt);
  return { id, title, personaKey: null, packet, createdAt };
}

export function hasOpenReviewRun(caseId: string): boolean {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT id FROM review_runs
       WHERE case_id = ? AND status IN ('Pending', 'Running', 'AwaitingHuman')
       LIMIT 1`,
    )
    .get(caseId) as { id: string } | undefined;
  return Boolean(row);
}

export function createPendingReviewRun(
  caseId: string,
  autonomyMode: AutonomyMode,
  packet: CasePacket,
): string {
  const db = getDb();
  const id = randomUUID();
  const ts = new Date().toISOString();
  db.prepare(
    `INSERT INTO review_runs (
      id, case_id, autonomy_mode, status, packet_snapshot_json,
      findings_json, exception, exception_reasons_json, eligible_actions_json,
      trace_json, created_at, updated_at
    ) VALUES (?, ?, ?, 'Pending', ?, '[]', 0, '[]', '[]', '[]', ?, ?)`,
  ).run(id, caseId, autonomyMode, JSON.stringify(packet), ts, ts);
  return id;
}

export function markReviewRunRunning(id: string): void {
  const db = getDb();
  db.prepare(
    `UPDATE review_runs SET status = 'Running', updated_at = ? WHERE id = ?`,
  ).run(new Date().toISOString(), id);
}

export function persistReviewRunResult(
  id: string,
  result: ReviewRunResult,
): void {
  const db = getDb();
  db.prepare(
    `UPDATE review_runs SET
      status = ?,
      findings_json = ?,
      recommendation_json = ?,
      decision_json = ?,
      exception = ?,
      exception_reasons_json = ?,
      eligible_actions_json = ?,
      trace_json = ?,
      error_message = ?,
      updated_at = ?
     WHERE id = ?`,
  ).run(
    result.status,
    JSON.stringify(result.findings),
    result.recommendation ? JSON.stringify(result.recommendation) : null,
    result.decision ? JSON.stringify(result.decision) : null,
    result.exception ? 1 : 0,
    JSON.stringify(result.exceptionReasons),
    JSON.stringify(result.eligibleActions),
    JSON.stringify(result.trace),
    result.errorMessage ?? null,
    new Date().toISOString(),
    id,
  );
}

export function getReviewRun(id: string): ReviewRunRow | null {
  const db = getDb();
  const r = db
    .prepare(
      `SELECT
        id,
        case_id as caseId,
        autonomy_mode as autonomyMode,
        status,
        packet_snapshot_json as packetSnapshotJson,
        findings_json as findingsJson,
        recommendation_json as recommendationJson,
        decision_json as decisionJson,
        exception,
        exception_reasons_json as exceptionReasonsJson,
        eligible_actions_json as eligibleActionsJson,
        trace_json as traceJson,
        error_message as errorMessage,
        created_at as createdAt,
        updated_at as updatedAt
      FROM review_runs WHERE id = ?`,
    )
    .get(id) as
    | {
        id: string;
        caseId: string;
        autonomyMode: AutonomyMode;
        status: ReviewRunStatus;
        packetSnapshotJson: string;
        findingsJson: string;
        recommendationJson: string | null;
        decisionJson: string | null;
        exception: number;
        exceptionReasonsJson: string;
        eligibleActionsJson: string;
        traceJson: string;
        errorMessage: string | null;
        createdAt: string;
        updatedAt: string;
      }
    | undefined;

  if (!r) return null;
  return mapReviewRun(r);
}

export function listReviewRunsForCase(caseId: string): ReviewRunRow[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT
        id,
        case_id as caseId,
        autonomy_mode as autonomyMode,
        status,
        packet_snapshot_json as packetSnapshotJson,
        findings_json as findingsJson,
        recommendation_json as recommendationJson,
        decision_json as decisionJson,
        exception,
        exception_reasons_json as exceptionReasonsJson,
        eligible_actions_json as eligibleActionsJson,
        trace_json as traceJson,
        error_message as errorMessage,
        created_at as createdAt,
        updated_at as updatedAt
      FROM review_runs WHERE case_id = ? ORDER BY created_at DESC`,
    )
    .all(caseId) as Parameters<typeof mapReviewRun>[0][];

  return rows.map(mapReviewRun);
}

function mapReviewRun(r: {
  id: string;
  caseId: string;
  autonomyMode: AutonomyMode;
  status: ReviewRunStatus;
  packetSnapshotJson: string;
  findingsJson: string;
  recommendationJson: string | null;
  decisionJson: string | null;
  exception: number;
  exceptionReasonsJson: string;
  eligibleActionsJson: string;
  traceJson: string;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}): ReviewRunRow {
  return {
    id: r.id,
    caseId: r.caseId,
    autonomyMode: r.autonomyMode,
    status: r.status,
    packetSnapshot: CasePacketSchema.parse(JSON.parse(r.packetSnapshotJson)),
    findings: parseJson(r.findingsJson, []),
    recommendation: r.recommendationJson
      ? parseJson(r.recommendationJson, null)
      : null,
    decision: r.decisionJson ? parseJson(r.decisionJson, null) : null,
    exception: Boolean(r.exception),
    exceptionReasons: parseJson(r.exceptionReasonsJson, []),
    eligibleActions: parseJson(r.eligibleActionsJson, []),
    trace: parseJson(r.traceJson, []),
    errorMessage: r.errorMessage,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

export function applyHumanDecision(
  runId: string,
  outcome: RecommendationOutcome,
  overrideReason?: string,
): ReviewRunRow | null {
  const run = getReviewRun(runId);
  if (!run || run.status !== 'AwaitingHuman' || !run.recommendation) {
    return null;
  }

  const isOverride = outcome !== run.recommendation.outcome;
  if (isOverride && !overrideReason?.trim()) {
    throw new Error('overrideReason is required when overriding the Recommendation');
  }

  const decision: Decision = {
    outcome,
    actor: 'human',
    overrideReason: isOverride ? overrideReason : undefined,
    decidedAt: new Date().toISOString(),
  };

  const eligibleActions = eligibleActionsFor(outcome);
  const trace = [
    ...run.trace,
    {
      at: decision.decidedAt,
      type: isOverride ? 'human_override' : 'human_accepted',
      message: isOverride
        ? `Human overrode Recommendation ${run.recommendation.outcome} → ${outcome}`
        : `Human accepted Recommendation ${outcome}`,
      detail: { overrideReason: decision.overrideReason },
    },
    {
      at: decision.decidedAt,
      type: 'run_completed',
      message: 'ReviewRun Completed',
    },
  ];

  const db = getDb();
  db.prepare(
    `UPDATE review_runs SET
      status = 'Completed',
      decision_json = ?,
      eligible_actions_json = ?,
      trace_json = ?,
      updated_at = ?
     WHERE id = ?`,
  ).run(
    JSON.stringify(decision),
    JSON.stringify(eligibleActions),
    JSON.stringify(trace),
    decision.decidedAt,
    runId,
  );

  return getReviewRun(runId);
}
