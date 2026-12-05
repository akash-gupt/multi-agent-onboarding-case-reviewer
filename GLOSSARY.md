# Onboarding Case Review

A bounded context for reviewing synthetic banking onboarding submissions via specialised agents and producing an auditable recommendation for human or conditional auto-acceptance.

## Language

**OnboardingCase**:
The aggregate root: a synthetic customer onboarding packet under review, including profile, identity, address, employment or company information, supporting documents, and basic risk indicators.
_Avoid_: Case file, application, KYC case (unless speaking informally)

**ReviewRun**:
A single execution of the review workflow against an **OnboardingCase**, under a chosen **AutonomyMode**. The same **OnboardingCase** may have many **ReviewRun**s.
_Avoid_: Job, workflow instance, session

**ReviewRunStatus**:
Where a **ReviewRun** sits in its lifecycle: `Pending`, `Running`, `AwaitingHuman`, `Completed`, or `Failed`.
_Avoid_: State, phase, status code

**CasePacket**:
The immutable synthetic payload of an **OnboardingCase** (profile, identity, address, employment or company, documents, risk indicators) as captured for a **ReviewRun**.
_Avoid_: Payload, DTO, form data

**AutonomyMode**:
How a **ReviewRun** treats human involvement: either human approval required for every **Recommendation**, or human review only when an **Exception** occurs.
_Avoid_: Automation level, confidence mode

**Exception**:
A condition that forces human involvement in exception-only **AutonomyMode**: a non-Approve **Recommendation**, agent failure after retries, or a high-risk **Finding**.
_Avoid_: Error (errors are technical; an **Exception** is a review-policy event)

**Finding**:
A structured, typed result from one specialised agent for a **ReviewRun**, including completeness status (healthy or degraded).
_Avoid_: Agent output, report, score (unless referring to a field inside a **Finding**)

**ExecutionTrace**:
The ordered, auditable record of hand-offs, retries, timestamps, and termination for a **ReviewRun**.
_Avoid_: Logs, debug output

**Recommendation**:
The orchestrated outcome of a **ReviewRun**: `Approve`, `Reject`, or `Refer`, plus the basis for that outcome. It is advisory until it becomes a **Decision**.
_Avoid_: Verdict, result, outcome (too vague)

**RecommendationPolicy**:
The explicit rules the **RecommendationAgent** must satisfy when turning **Finding**s into a **Recommendation** (degraded findings block Approve; critical risk and severe identity issues bias Reject or Refer; missing required documents yield Refer).
_Avoid_: Heuristics, prompt-only judgment

**Decision**:
The accepted outcome of a **ReviewRun**: either a human-confirmed **Recommendation**, or a **Recommendation** auto-accepted when **AutonomyMode** is exception-only and no **Exception** occurred.
_Avoid_: Approval (ambiguous with Approve recommendation)

**Action**:
An external side effect that would follow a **Decision** (for example opening an account). This system records eligibility only and never executes **Action**s.
_Avoid_: Operation, side effect (in domain speech)

**Orchestrator**:
The non-agent coordinator that assigns work, joins **Finding**s, invokes the **Recommendation** step, applies **AutonomyMode** rules, and terminates the **ReviewRun**.
_Avoid_: Supervisor agent, manager agent

**DocumentCompletenessAgent**:
Specialised agent whose goal is to assess whether required supporting documents are present and consistent with claimed document types for the **OnboardingCase**.

**IdentityConsistencyAgent**:
Specialised agent whose goal is to cross-check identity, address, and profile fields for internal consistency on the **OnboardingCase**.

**RiskIndicatorAgent**:
Specialised agent whose goal is to evaluate synthetic risk indicators and emit risk-oriented **Finding**s for the **OnboardingCase**.

**RecommendationAgent**:
Specialised agent whose goal is to consume analyst **Finding**s and produce the **Recommendation** for a **ReviewRun**.
