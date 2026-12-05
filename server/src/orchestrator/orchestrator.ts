import { runDocumentCompletenessAgent } from '../agents/documentCompleteness.js';
import { runIdentityConsistencyAgent } from '../agents/identityConsistency.js';
import { runRiskIndicatorAgent } from '../agents/riskIndicator.js';
import { runRecommendationAgent } from '../agents/recommendation.js';
import {
  eligibleActionsFor,
  recommendationCreatesException,
} from '../domain/recommendationPolicy.js';
import {
  AnalystFinding,
  AutonomyMode,
  CasePacket,
  Decision,
  EligibleAction,
  Recommendation,
  ReviewRunStatus,
  TraceEvent,
} from '../domain/types.js';

export type OrchestratorHooks = {
  forceDocumentFailTimes?: number;
  forceIdentityFailTimes?: number;
  forceRiskFailTimes?: number;
};

export type ReviewRunResult = {
  status: ReviewRunStatus;
  findings: AnalystFinding[];
  recommendation: Recommendation | null;
  decision: Decision | null;
  exception: boolean;
  exceptionReasons: string[];
  eligibleActions: EligibleAction[];
  trace: TraceEvent[];
  errorMessage?: string;
};

function now(): string {
  return new Date().toISOString();
}

function push(
  trace: TraceEvent[],
  type: string,
  message: string,
  agent?: string,
  detail?: Record<string, unknown>,
): void {
  trace.push({ at: now(), type, message, agent, detail });
}

export async function executeReviewRun(
  packet: CasePacket,
  autonomyMode: AutonomyMode,
  hooks: OrchestratorHooks = {},
): Promise<ReviewRunResult> {
  const trace: TraceEvent[] = [];
  push(trace, 'run_started', `ReviewRun started under ${autonomyMode}`);

  try {
    push(trace, 'fan_out', 'Dispatching analyst agents in parallel', undefined, {
      agents: [
        'document_completeness',
        'identity_consistency',
        'risk_indicator',
      ],
    });

    const [docs, identity, risk] = await Promise.all([
      runDocumentCompletenessAgent(packet, {
        forceFailTimes: hooks.forceDocumentFailTimes,
      }).then((f) => {
        push(
          trace,
          f.status === 'degraded' ? 'agent_degraded' : 'agent_completed',
          f.summary,
          f.agent,
          { status: f.status },
        );
        return f;
      }),
      runIdentityConsistencyAgent(packet, {
        forceFailTimes: hooks.forceIdentityFailTimes,
      }).then((f) => {
        push(
          trace,
          f.status === 'degraded' ? 'agent_degraded' : 'agent_completed',
          f.summary,
          f.agent,
          { status: f.status },
        );
        return f;
      }),
      runRiskIndicatorAgent(packet, {
        forceFailTimes: hooks.forceRiskFailTimes,
      }).then((f) => {
        push(
          trace,
          f.status === 'degraded' ? 'agent_degraded' : 'agent_completed',
          f.summary,
          f.agent,
          { status: f.status },
        );
        return f;
      }),
    ]);

    const findings: AnalystFinding[] = [docs, identity, risk];
    push(trace, 'barrier_join', 'All analyst findings joined');

    push(trace, 'hand_off', 'Handing findings to RecommendationAgent', 'recommendation_agent');
    const recommendation = await runRecommendationAgent(packet, findings);
    push(
      trace,
      'recommendation_produced',
      `Recommendation: ${recommendation.outcome}`,
      'recommendation_agent',
      { policyCodes: recommendation.policyCodes },
    );

    const exceptionReasons: string[] = [];
    if (recommendation.outcome !== 'Approve') {
      exceptionReasons.push(`recommendation_${recommendation.outcome.toLowerCase()}`);
    }
    for (const f of findings) {
      if (f.status === 'degraded') {
        exceptionReasons.push(`degraded:${f.agent}`);
      }
    }
    if (recommendationCreatesException(recommendation, findings)) {
      if (
        findings.some(
          (f) =>
            f.agent === 'risk_indicator' &&
            f.status === 'healthy' &&
            (f.signals.riskScore >= 70 ||
              f.signals.flags.includes('sanctions_hit')),
        )
      ) {
        exceptionReasons.push('high_risk_finding');
      }
    }

    const exception = recommendationCreatesException(recommendation, findings);
    const eligibleActions = eligibleActionsFor(recommendation.outcome);

    if (
      autonomyMode === 'human_review_on_exception' &&
      !exception
    ) {
      const decision: Decision = {
        outcome: recommendation.outcome,
        actor: 'system',
        decidedAt: now(),
      };
      push(
        trace,
        'auto_decision',
        'No Exception — system accepted Recommendation as Decision',
        undefined,
        { outcome: decision.outcome },
      );
      push(trace, 'run_completed', 'ReviewRun Completed');
      return {
        status: 'Completed',
        findings,
        recommendation,
        decision,
        exception: false,
        exceptionReasons: [],
        eligibleActions,
        trace,
      };
    }

    push(
      trace,
      'awaiting_human',
      autonomyMode === 'human_approval_required'
        ? 'AutonomyMode requires human approval for every Recommendation'
        : `Exception detected: ${[...new Set(exceptionReasons)].join(', ')}`,
      undefined,
      { exception, exceptionReasons: [...new Set(exceptionReasons)] },
    );

    return {
      status: 'AwaitingHuman',
      findings,
      recommendation,
      decision: null,
      exception,
      exceptionReasons: [...new Set(exceptionReasons)],
      eligibleActions,
      trace,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    push(trace, 'run_failed', message);
    return {
      status: 'Failed',
      findings: [],
      recommendation: null,
      decision: null,
      exception: true,
      exceptionReasons: ['orchestrator_failure'],
      eligibleActions: [],
      trace,
      errorMessage: message,
    };
  }
}
