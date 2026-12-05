export type AutonomyMode =
  | 'human_approval_required'
  | 'human_review_on_exception';

export type ReviewRunStatus =
  | 'Pending'
  | 'Running'
  | 'AwaitingHuman'
  | 'Completed'
  | 'Failed';

export type RecommendationOutcome = 'Approve' | 'Reject' | 'Refer';

export type CasePacket = {
  customerProfile: {
    fullName: string;
    dateOfBirth: string;
    nationality: string;
    email: string;
    phone: string;
    customerType: 'retail' | 'sme';
  };
  identity: Record<string, string>;
  address: Record<string, string | number | undefined>;
  employment: Record<string, string | number>;
  documents: {
    type: string;
    filename: string;
    status: string;
    claimedName?: string;
    claimedDob?: string;
  }[];
  riskIndicators: Record<string, string | number | boolean>;
};

export type OnboardingCase = {
  id: string;
  title: string;
  personaKey: string | null;
  packet: CasePacket;
  createdAt: string;
};

export type AnalystFinding = {
  agent: string;
  status: 'healthy' | 'degraded';
  summary: string;
  issues: { code: string; severity: string; message: string }[];
  signals: Record<string, unknown>;
  degradedReason?: string;
};

export type ReviewRun = {
  id: string;
  caseId: string;
  autonomyMode: AutonomyMode;
  status: ReviewRunStatus;
  packetSnapshot: CasePacket;
  findings: AnalystFinding[];
  recommendation: {
    outcome: RecommendationOutcome;
    basis: string;
    policyCodes: string[];
    producedBy: string;
  } | null;
  decision: {
    outcome: RecommendationOutcome;
    actor: 'system' | 'human';
    overrideReason?: string;
    decidedAt: string;
  } | null;
  exception: boolean;
  exceptionReasons: string[];
  eligibleActions: {
    code: string;
    description: string;
    executed: false;
  }[];
  trace: {
    at: string;
    type: string;
    message: string;
    agent?: string;
    detail?: Record<string, unknown>;
  }[];
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
};
