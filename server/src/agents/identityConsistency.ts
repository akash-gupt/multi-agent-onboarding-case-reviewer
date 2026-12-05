import { evaluateWithRetry } from './retry.js';
import { mockLlmNarrate } from './mockLlm.js';
import {
  CasePacket,
  IdentityFindingSchema,
  type AnalystFinding,
} from '../domain/types.js';

function normalize(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export async function runIdentityConsistencyAgent(
  packet: CasePacket,
  options?: { forceFailTimes?: number },
): Promise<AnalystFinding> {
  return evaluateWithRetry('identity_consistency', async (attempt) => {
    if (options?.forceFailTimes && attempt <= options.forceFailTimes) {
      throw new Error('Simulated identity agent failure');
    }

    const narrative = await mockLlmNarrate('identity_consistency', packet);
    const mismatches: string[] = [];
    const issues: {
      code: string;
      severity: 'info' | 'warn' | 'critical';
      message: string;
    }[] = [];

    if (normalize(packet.customerProfile.fullName) !== normalize(packet.identity.nameOnId)) {
      mismatches.push('fullName vs nameOnId');
      issues.push({
        code: 'id_mismatch_severe',
        severity: 'critical',
        message: `Profile name "${packet.customerProfile.fullName}" does not match ID name "${packet.identity.nameOnId}".`,
      });
    }

    if (packet.customerProfile.dateOfBirth !== packet.identity.dobOnId) {
      mismatches.push('dateOfBirth vs dobOnId');
      issues.push({
        code: 'id_mismatch_severe',
        severity: 'critical',
        message: `Profile DOB ${packet.customerProfile.dateOfBirth} does not match ID DOB ${packet.identity.dobOnId}.`,
      });
    }

    const addressDoc = packet.documents.find(
      (d) => d.type === 'proof_of_address' && d.status === 'provided',
    );
    if (
      addressDoc?.claimedName &&
      normalize(addressDoc.claimedName) !== normalize(packet.customerProfile.fullName)
    ) {
      mismatches.push('proof_of_address claimedName');
      issues.push({
        code: 'address_name_warn',
        severity: 'warn',
        message: `Proof of address name "${addressDoc.claimedName}" differs from profile name.`,
      });
    }

    if (packet.address.yearsAtAddress < 0.5) {
      issues.push({
        code: 'short_address_tenure',
        severity: 'info',
        message: 'Customer has been at the address for less than 6 months.',
      });
    }

    const severe = issues.some((i) => i.code === 'id_mismatch_severe');
    const finding = IdentityFindingSchema.parse({
      agent: 'identity_consistency',
      status: 'healthy',
      summary: severe
        ? `${narrative} Severe identity inconsistencies detected.`
        : mismatches.length
          ? `${narrative} Minor inconsistencies noted.`
          : `${narrative} Identity fields are consistent.`,
      issues,
      signals: { consistent: mismatches.length === 0, mismatches },
    });

    return finding;
  });
}
