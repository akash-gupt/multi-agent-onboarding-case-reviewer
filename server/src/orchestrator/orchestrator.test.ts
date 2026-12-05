import { describe, expect, it } from 'vitest';
import { seedCases } from '../db/seedData.js';
import { executeReviewRun } from './orchestrator.js';

function packetByPersona(key: string) {
  const found = seedCases.find((c) => c.personaKey === key);
  if (!found) throw new Error(`Missing seed persona ${key}`);
  return found.packet;
}

describe('Orchestrator', () => {
  it('fans out analysts, applies policy, and auto-decides Approve in exception-only mode', async () => {
    const result = await executeReviewRun(
      packetByPersona('clean_retail'),
      'human_review_on_exception',
    );

    expect(result.findings).toHaveLength(3);
    expect(result.findings.map((f) => f.agent).sort()).toEqual([
      'document_completeness',
      'identity_consistency',
      'risk_indicator',
    ]);
    expect(result.recommendation?.outcome).toBe('Approve');
    expect(result.status).toBe('Completed');
    expect(result.decision?.actor).toBe('system');
    expect(result.exception).toBe(false);
    expect(result.trace.some((t) => t.type === 'fan_out')).toBe(true);
    expect(result.trace.some((t) => t.type === 'barrier_join')).toBe(true);
    expect(result.trace.some((t) => t.type === 'auto_decision')).toBe(true);
    expect(result.eligibleActions.every((a) => a.executed === false)).toBe(true);
  });

  it('awaits human when Exception occurs in exception-only mode (missing docs → Refer)', async () => {
    const result = await executeReviewRun(
      packetByPersona('missing_documents'),
      'human_review_on_exception',
    );

    expect(result.recommendation?.outcome).toBe('Refer');
    expect(result.status).toBe('AwaitingHuman');
    expect(result.decision).toBeNull();
    expect(result.exception).toBe(true);
    expect(result.trace.some((t) => t.type === 'awaiting_human')).toBe(true);
  });

  it('always awaits human in human_approval_required mode even for clean Approve', async () => {
    const result = await executeReviewRun(
      packetByPersona('clean_retail'),
      'human_approval_required',
    );

    expect(result.recommendation?.outcome).toBe('Approve');
    expect(result.status).toBe('AwaitingHuman');
    expect(result.decision).toBeNull();
  });

  it('rejects sanctions-style high risk cases', async () => {
    const result = await executeReviewRun(
      packetByPersona('high_risk'),
      'human_review_on_exception',
    );

    expect(result.recommendation?.outcome).toBe('Reject');
    expect(result.status).toBe('AwaitingHuman');
    expect(result.exception).toBe(true);
  });

  it('degrades failed analyst output and blocks Approve', async () => {
    const result = await executeReviewRun(
      packetByPersona('clean_retail'),
      'human_review_on_exception',
      { forceDocumentFailTimes: 99 },
    );

    const docs = result.findings.find((f) => f.agent === 'document_completeness');
    expect(docs?.status).toBe('degraded');
    expect(result.recommendation?.outcome).toBe('Refer');
    expect(result.status).toBe('AwaitingHuman');
  });
});
