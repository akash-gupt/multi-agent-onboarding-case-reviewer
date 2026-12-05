import {
  AnalystFinding,
  CRITICAL_RISK_FLAGS,
  HIGH_RISK_SCORE_THRESHOLD,
  Recommendation,
  RecommendationOutcome,
} from './types.js';

export type PolicyEvaluation = {
  outcome: RecommendationOutcome;
  basis: string;
  policyCodes: string[];
  isHighRiskException: boolean;
};

function hasCriticalIssue(findings: AnalystFinding[]): boolean {
  return findings.some((f) => f.issues.some((i) => i.severity === 'critical'));
}

function riskFinding(findings: AnalystFinding[]) {
  return findings.find((f) => f.agent === 'risk_indicator');
}

function documentFinding(findings: AnalystFinding[]) {
  return findings.find((f) => f.agent === 'document_completeness');
}

function identityFinding(findings: AnalystFinding[]) {
  return findings.find((f) => f.agent === 'identity_consistency');
}

export function evaluateRecommendationPolicy(
  findings: AnalystFinding[],
): PolicyEvaluation {
  const codes: string[] = [];
  const risk = riskFinding(findings);
  const docs = documentFinding(findings);
  const identity = identityFinding(findings);

  const anyDegraded = findings.some((f) => f.status === 'degraded');
  if (anyDegraded) {
    codes.push('degraded_finding_blocks_approve');
  }

  const flags = risk?.status === 'healthy' ? risk.signals.flags : [];
  const riskScore = risk?.status === 'healthy' ? risk.signals.riskScore : 100;
  const criticalFlag = flags.some((f) =>
    (CRITICAL_RISK_FLAGS as readonly string[]).includes(f),
  );
  const highRisk =
    criticalFlag ||
    riskScore >= HIGH_RISK_SCORE_THRESHOLD ||
    hasCriticalIssue(findings);

  if (highRisk) {
    codes.push('high_risk_exception');
  }

  const missingDocs =
    docs?.status === 'healthy' && docs.signals.missingRequired.length > 0;
  if (missingDocs) {
    codes.push('missing_required_documents');
  }

  const severeId =
    identity?.status === 'healthy' &&
    identity.issues.some((i) => i.code === 'id_mismatch_severe');
  if (severeId) {
    codes.push('severe_identity_mismatch');
  }

  const sanctions = flags.includes('sanctions_hit');

  let outcome: RecommendationOutcome;

  if (anyDegraded) {
    outcome = 'Refer';
    codes.push('policy_refer_degraded');
  } else if (sanctions || severeId) {
    outcome = 'Reject';
    codes.push(sanctions ? 'policy_reject_sanctions' : 'policy_reject_severe_id');
  } else if (missingDocs) {
    outcome = 'Refer';
    codes.push('policy_refer_missing_docs');
  } else if (highRisk) {
    outcome = 'Refer';
    codes.push('policy_refer_high_risk');
  } else {
    outcome = 'Approve';
    codes.push('policy_approve_clear_or_warn_only');
  }

  const basisParts: string[] = [
    `Outcome ${outcome} under RecommendationPolicy.`,
  ];
  if (docs) basisParts.push(`Documents: ${docs.summary}`);
  if (identity) basisParts.push(`Identity: ${identity.summary}`);
  if (risk) basisParts.push(`Risk: ${risk.summary}`);
  if (anyDegraded) {
    basisParts.push(
      'One or more analyst findings were degraded after retries; Approve is blocked.',
    );
  }

  return {
    outcome,
    basis: basisParts.join(' '),
    policyCodes: codes,
    isHighRiskException: highRisk,
  };
}

/** Ensures a recommendation agent result still obeys hard policy gates. */
export function enforceRecommendationPolicy(
  findings: AnalystFinding[],
  proposed: Pick<Recommendation, 'outcome' | 'basis'>,
): Recommendation {
  const evaluated = evaluateRecommendationPolicy(findings);
  const outcome = evaluated.outcome;
  const basis =
    proposed.outcome === outcome
      ? proposed.basis
      : `${proposed.basis} [Adjusted by RecommendationPolicy to ${outcome}: mock/LLM proposal was ${proposed.outcome}.]`;

  return {
    outcome,
    basis,
    policyCodes: evaluated.policyCodes,
    producedBy: 'recommendation_agent',
  };
}

export function recommendationCreatesException(
  recommendation: Recommendation,
  findings: AnalystFinding[],
): boolean {
  if (recommendation.outcome !== 'Approve') return true;
  if (findings.some((f) => f.status === 'degraded')) return true;
  const evaluated = evaluateRecommendationPolicy(findings);
  return evaluated.isHighRiskException;
}

export function eligibleActionsFor(
  outcome: RecommendationOutcome,
): { code: string; description: string; executed: false }[] {
  if (outcome === 'Approve') {
    return [
      {
        code: 'open_account',
        description: 'Open retail/SME account product (not executed in this system).',
        executed: false,
      },
      {
        code: 'send_welcome_pack',
        description: 'Queue welcome communications (not executed).',
        executed: false,
      },
    ];
  }
  if (outcome === 'Reject') {
    return [
      {
        code: 'notify_decline',
        description: 'Notify applicant of decline (not executed).',
        executed: false,
      },
      {
        code: 'retain_audit_pack',
        description: 'Retain audit pack per retention policy (not executed).',
        executed: false,
      },
    ];
  }
  return [
    {
      code: 'create_manual_queue_item',
      description: 'Place case on manual review queue (not executed).',
      executed: false,
    },
  ];
}
