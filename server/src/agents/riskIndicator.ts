import { evaluateWithRetry } from './retry.js';
import { mockLlmNarrate } from './mockLlm.js';
import {
  CasePacket,
  RiskFindingSchema,
  type AnalystFinding,
} from '../domain/types.js';

export async function runRiskIndicatorAgent(
  packet: CasePacket,
  options?: { forceFailTimes?: number },
): Promise<AnalystFinding> {
  return evaluateWithRetry('risk_indicator', async (attempt) => {
    if (options?.forceFailTimes && attempt <= options.forceFailTimes) {
      throw new Error('Simulated risk agent failure');
    }

    const narrative = await mockLlmNarrate('risk_indicator', packet);
    const flags: string[] = [];
    const issues: {
      code: string;
      severity: 'info' | 'warn' | 'critical';
      message: string;
    }[] = [];

    const r = packet.riskIndicators;
    let riskScore = Math.round(
      r.countryRiskScore * 0.35 +
        r.productRiskScore * 0.35 +
        (r.pepFlag ? 25 : 0) +
        (r.adverseMediaFlag ? 15 : 0) +
        (r.sourceOfFundsClarity === 'unclear'
          ? 20
          : r.sourceOfFundsClarity === 'partial'
            ? 10
            : 0),
    );
    riskScore = Math.min(100, riskScore);

    if (r.sanctionsFlag) {
      flags.push('sanctions_hit');
      issues.push({
        code: 'sanctions_hit',
        severity: 'critical',
        message: 'Synthetic sanctions indicator is positive.',
      });
      riskScore = Math.max(riskScore, 95);
    }
    if (r.pepFlag) {
      flags.push('pep');
      issues.push({
        code: 'pep_flag',
        severity: 'warn',
        message: 'Customer is flagged as PEP (synthetic).',
      });
    }
    if (r.adverseMediaFlag) {
      flags.push('adverse_media');
      issues.push({
        code: 'adverse_media',
        severity: 'warn',
        message: 'Adverse media indicator set (synthetic).',
      });
    }
    if (riskScore >= 70) {
      issues.push({
        code: 'elevated_risk_score',
        severity: 'critical',
        message: `Composite risk score ${riskScore} meets high-risk threshold.`,
      });
    }

    const finding = RiskFindingSchema.parse({
      agent: 'risk_indicator',
      status: 'healthy',
      summary: `${narrative} Composite riskScore=${riskScore}; flags=[${flags.join(', ') || 'none'}].`,
      issues,
      signals: { riskScore, flags },
    });

    return finding;
  });
}
