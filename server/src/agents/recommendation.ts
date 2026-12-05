import { mockLlmNarrate } from './mockLlm.js';
import {
  enforceRecommendationPolicy,
  evaluateRecommendationPolicy,
} from '../domain/recommendationPolicy.js';
import {
  AnalystFinding,
  CasePacket,
  Recommendation,
} from '../domain/types.js';

export async function runRecommendationAgent(
  packet: CasePacket,
  findings: AnalystFinding[],
): Promise<Recommendation> {
  const narrative = await mockLlmNarrate('recommendation', packet);
  const evaluated = evaluateRecommendationPolicy(findings);

  // Mock "LLM" proposes the policy outcome (deterministic). A real LLM could
  // propose something else; enforceRecommendationPolicy would correct it.
  const proposed = {
    outcome: evaluated.outcome,
    basis: `${narrative} ${evaluated.basis}`,
  };

  return enforceRecommendationPolicy(findings, proposed);
}
