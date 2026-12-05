import { evaluateWithRetry } from './retry.js';
import { mockLlmNarrate } from './mockLlm.js';
import {
  CasePacket,
  DocumentFindingSchema,
  REQUIRED_DOCUMENT_TYPES,
  type AnalystFinding,
} from '../domain/types.js';

export async function runDocumentCompletenessAgent(
  packet: CasePacket,
  options?: { forceFailTimes?: number },
): Promise<AnalystFinding> {
  return evaluateWithRetry('document_completeness', async (attempt) => {
    if (options?.forceFailTimes && attempt <= options.forceFailTimes) {
      throw new Error('Simulated document agent failure');
    }

    const narrative = await mockLlmNarrate('document_completeness', packet);
    const present = packet.documents
      .filter((d) => d.status === 'provided')
      .map((d) => d.type);
    const missingRequired = REQUIRED_DOCUMENT_TYPES.filter(
      (req) =>
        !packet.documents.some((d) => d.type === req && d.status === 'provided'),
    );
    const typeMismatches = packet.documents
      .filter((d) => d.status === 'provided' && d.type.startsWith('other_'))
      .map((d) => `${d.filename} typed as ${d.type}`);

    const issues = [
      ...missingRequired.map((t) => ({
        code: 'missing_required_document',
        severity: 'critical' as const,
        message: `Required document missing: ${t}`,
      })),
      ...typeMismatches.map((m) => ({
        code: 'type_mismatch',
        severity: 'warn' as const,
        message: m,
      })),
    ];

    const finding = DocumentFindingSchema.parse({
      agent: 'document_completeness',
      status: 'healthy',
      summary:
        missingRequired.length === 0
          ? `${narrative} All required documents present (${present.length} files).`
          : `${narrative} Missing required: ${missingRequired.join(', ')}.`,
      issues,
      signals: { missingRequired, present, typeMismatches },
    });

    return finding;
  });
}
