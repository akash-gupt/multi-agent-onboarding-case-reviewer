import {
  AnalystAgentId,
  AnalystFinding,
} from '../domain/types.js';

const MAX_RETRIES = Number(process.env.MAX_AGENT_RETRIES ?? 2);

export type RetryTrace = {
  agent: AnalystAgentId;
  attempts: number;
  errors: string[];
};

export async function evaluateWithRetry(
  agent: AnalystAgentId,
  work: (attempt: number) => Promise<AnalystFinding>,
): Promise<AnalystFinding> {
  const errors: string[] = [];
  const maxAttempts = MAX_RETRIES + 1;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await work(attempt);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      errors.push(`attempt ${attempt}: ${message}`);
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 20 * attempt));
      }
    }
  }

  return degradedFinding(agent, errors.join('; '));
}

function degradedFinding(
  agent: AnalystAgentId,
  reason: string,
): AnalystFinding {
  const base = {
    status: 'degraded' as const,
    summary: `Agent ${agent} failed after retries.`,
    issues: [
      {
        code: 'agent_incomplete',
        severity: 'critical' as const,
        message: reason,
      },
    ],
    degradedReason: reason,
  };

  if (agent === 'document_completeness') {
    return {
      ...base,
      agent,
      signals: { missingRequired: [], present: [], typeMismatches: [] },
    };
  }
  if (agent === 'identity_consistency') {
    return {
      ...base,
      agent,
      signals: { consistent: false, mismatches: ['unavailable'] },
    };
  }
  return {
    ...base,
    agent: 'risk_indicator',
    signals: { riskScore: 100, flags: ['agent_failure'] },
  };
}
