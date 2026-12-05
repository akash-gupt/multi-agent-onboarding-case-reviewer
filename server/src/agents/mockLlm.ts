import { CasePacket } from '../domain/types.js';

/**
 * Deterministic "LLM" seam. Returns narrative hints only; structured findings
 * and RecommendationPolicy remain authoritative in TypeScript.
 */
export async function mockLlmNarrate(
  role: string,
  packet: CasePacket,
): Promise<string> {
  await delay(15);
  const name = packet.customerProfile.fullName;
  return `[mock:${role}] Reviewed synthetic packet for ${name}.`;
}

export async function maybeFailForTest(hook?: () => void): Promise<void> {
  if (hook) hook();
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
