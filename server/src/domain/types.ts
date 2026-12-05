import { z } from 'zod';

export const AutonomyModeSchema = z.enum([
  'human_approval_required',
  'human_review_on_exception',
]);
export type AutonomyMode = z.infer<typeof AutonomyModeSchema>;

export const ReviewRunStatusSchema = z.enum([
  'Pending',
  'Running',
  'AwaitingHuman',
  'Completed',
  'Failed',
]);
export type ReviewRunStatus = z.infer<typeof ReviewRunStatusSchema>;

export const RecommendationOutcomeSchema = z.enum(['Approve', 'Reject', 'Refer']);
export type RecommendationOutcome = z.infer<typeof RecommendationOutcomeSchema>;

export const DocumentInfoSchema = z.object({
  type: z.string(),
  filename: z.string(),
  status: z.enum(['provided', 'missing', 'expired']),
  claimedName: z.string().optional(),
  claimedDob: z.string().optional(),
});

export const CasePacketSchema = z.object({
  customerProfile: z.object({
    fullName: z.string(),
    dateOfBirth: z.string(),
    nationality: z.string(),
    email: z.string().email(),
    phone: z.string(),
    customerType: z.enum(['retail', 'sme']),
  }),
  identity: z.object({
    idType: z.string(),
    idNumber: z.string(),
    idCountry: z.string(),
    idExpiry: z.string(),
    nameOnId: z.string(),
    dobOnId: z.string(),
  }),
  address: z.object({
    line1: z.string(),
    line2: z.string().optional(),
    city: z.string(),
    postcode: z.string(),
    country: z.string(),
    yearsAtAddress: z.number(),
  }),
  employment: z.object({
    status: z.string(),
    employerOrCompany: z.string(),
    occupation: z.string(),
    annualIncomeGbp: z.number(),
  }),
  documents: z.array(DocumentInfoSchema),
  riskIndicators: z.object({
    pepFlag: z.boolean(),
    sanctionsFlag: z.boolean(),
    adverseMediaFlag: z.boolean(),
    countryRiskScore: z.number().min(0).max(100),
    productRiskScore: z.number().min(0).max(100),
    sourceOfFundsClarity: z.enum(['clear', 'partial', 'unclear']),
  }),
});
export type CasePacket = z.infer<typeof CasePacketSchema>;

export const IssueSeveritySchema = z.enum(['info', 'warn', 'critical']);
export type IssueSeverity = z.infer<typeof IssueSeveritySchema>;

export const FindingIssueSchema = z.object({
  code: z.string(),
  severity: IssueSeveritySchema,
  message: z.string(),
});

export const DocumentSignalsSchema = z.object({
  missingRequired: z.array(z.string()),
  present: z.array(z.string()),
  typeMismatches: z.array(z.string()),
});

export const IdentitySignalsSchema = z.object({
  consistent: z.boolean(),
  mismatches: z.array(z.string()),
});

export const RiskSignalsSchema = z.object({
  riskScore: z.number().min(0).max(100),
  flags: z.array(z.string()),
});

export const AnalystAgentIdSchema = z.enum([
  'document_completeness',
  'identity_consistency',
  'risk_indicator',
]);
export type AnalystAgentId = z.infer<typeof AnalystAgentIdSchema>;

export const DocumentFindingSchema = z.object({
  agent: z.literal('document_completeness'),
  status: z.enum(['healthy', 'degraded']),
  summary: z.string(),
  issues: z.array(FindingIssueSchema),
  signals: DocumentSignalsSchema,
  degradedReason: z.string().optional(),
});

export const IdentityFindingSchema = z.object({
  agent: z.literal('identity_consistency'),
  status: z.enum(['healthy', 'degraded']),
  summary: z.string(),
  issues: z.array(FindingIssueSchema),
  signals: IdentitySignalsSchema,
  degradedReason: z.string().optional(),
});

export const RiskFindingSchema = z.object({
  agent: z.literal('risk_indicator'),
  status: z.enum(['healthy', 'degraded']),
  summary: z.string(),
  issues: z.array(FindingIssueSchema),
  signals: RiskSignalsSchema,
  degradedReason: z.string().optional(),
});

export const AnalystFindingSchema = z.discriminatedUnion('agent', [
  DocumentFindingSchema,
  IdentityFindingSchema,
  RiskFindingSchema,
]);
export type AnalystFinding = z.infer<typeof AnalystFindingSchema>;

export const RecommendationSchema = z.object({
  outcome: RecommendationOutcomeSchema,
  basis: z.string(),
  policyCodes: z.array(z.string()),
  producedBy: z.literal('recommendation_agent'),
});
export type Recommendation = z.infer<typeof RecommendationSchema>;

export const DecisionSchema = z.object({
  outcome: RecommendationOutcomeSchema,
  actor: z.enum(['system', 'human']),
  overrideReason: z.string().optional(),
  decidedAt: z.string(),
});
export type Decision = z.infer<typeof DecisionSchema>;

export const EligibleActionSchema = z.object({
  code: z.string(),
  description: z.string(),
  executed: z.literal(false),
});
export type EligibleAction = z.infer<typeof EligibleActionSchema>;

export const TraceEventSchema = z.object({
  at: z.string(),
  type: z.string(),
  message: z.string(),
  agent: z.string().optional(),
  detail: z.record(z.unknown()).optional(),
});
export type TraceEvent = z.infer<typeof TraceEventSchema>;

export const CRITICAL_RISK_FLAGS = [
  'sanctions_hit',
  'id_mismatch_severe',
] as const;

export const HIGH_RISK_SCORE_THRESHOLD = 70;

export const REQUIRED_DOCUMENT_TYPES = [
  'passport_or_national_id',
  'proof_of_address',
] as const;
