# Multi-Agent Onboarding Case Reviewer

Full-stack demo where specialised AI agents review a **synthetic** banking onboarding packet and produce an auditable **Recommendation**, then a **Decision** under one of two autonomy modes.

Domain language is defined in [`GLOSSARY.md`](./GLOSSARY.md). Architecture trade-offs live in [`docs/adr/`](./docs/adr/).

## Quick start

```bash
# Terminal 1 — API (auto-seeds SQLite on first boot)
cd server
npm install
npm run db:seed   # optional; server also auto-seeds if empty
npm run dev       # http://localhost:3001

# Terminal 2 — UI
cd client
npm install
npm run dev       # http://localhost:5173 (proxies /api → :3001)
```

Copy [`.env.example`](./.env.example) to `server/.env` if you need to override `PORT` or `DATABASE_PATH`.

### Tests

```bash
cd server && npm test
```

## Architecture

```
client (React + Vite + TS)
  └── REST JSON ──► server (Express + TS)
                      ├── SQLite (OnboardingCase, ReviewRun audit)
                      ├── Orchestrator (state machine, fan-out/join)
                      ├── Analyst agents → typed Findings
                      ├── RecommendationAgent → Recommendation
                      └── RecommendationPolicy (hard gates; Actions never executed)
```

- **Frontend / backend separation**: UI is a React SPA; all workflow logic and persistence sit in the Node API.
- **Orchestrator** (not an agent) coordinates parallel analyst agents, joins findings, invokes recommendation, applies autonomy rules, and terminates the run.
- **AI vs actions**: agents produce **Recommendation**s; humans or exception-only auto-accept produce **Decision**s; **Action**s are listed as eligible only and never executed.

## Agent responsibilities

| Agent | Goal | Input | Output |
| --- | --- | --- | --- |
| **DocumentCompletenessAgent** | Required docs present & typed correctly | `CasePacket` | `Finding` (`document_completeness`) |
| **IdentityConsistencyAgent** | Profile / ID / address consistency | `CasePacket` | `Finding` (`identity_consistency`) |
| **RiskIndicatorAgent** | Composite risk score & flags | `CasePacket` | `Finding` (`risk_indicator`) |
| **RecommendationAgent** | Policy-backed outcome + basis | `CasePacket` + analyst findings | `Recommendation` |

Shared finding envelope: `status`, `summary`, `issues[]`, typed `signals`, optional `degradedReason`.

## Workflow and orchestration

1. User selects or uploads an **OnboardingCase** and an **AutonomyMode**.
2. API creates a **ReviewRun** (`Pending` → `Running`). Only one open run per case.
3. Orchestrator fans out the three analysts in parallel (retry up to 2 times; degraded finding on exhaustion).
4. Barrier join → **RecommendationAgent** → **RecommendationPolicy** enforcement.
5. Autonomy:
   - `human_approval_required` → always `AwaitingHuman`
   - `human_review_on_exception` → auto **Decision** (`actor: system`) only for clean `Approve`; else `AwaitingHuman`
6. **Exception** = non-Approve recommendation, degraded finding after retries, or high-risk finding (`riskScore ≥ 70` or critical flags such as `sanctions_hit` / severe ID mismatch).
7. Human accepts or overrides (override reason required) → `Completed`. Orchestrator failure → `Failed` with trace.

## Synthetic sample data

- Seeded personas in `server/src/db/seedData.ts` (clean, missing docs, identity mismatch, high risk, borderline).
- Upload sample: [`samples/synthetic-case-upload.json`](./samples/synthetic-case-upload.json).
- Schema: `server/src/db/schema.ts` (SQLite tables `onboarding_cases`, `review_runs`).

## Assumptions

- All data is synthetic; no real PII or banking records.
- Mock LLM is deterministic; structured policy in TypeScript is authoritative.
- Demo has no authentication.
- SQLite file lives under `server/data/` (gitignored).

## Completed functionality

- Create/select/upload synthetic cases
- Four specialised agents + custom orchestrator
- Typed contracts (Zod) between agents
- Two autonomy modes with exception handling
- Execution trace, findings, recommendation, decision UI
- Graceful agent failure → degraded findings → Refer
- Eligible actions recorded but never executed
- Automated orchestrator tests
- Glossary + ADRs + README

## Known limitations

- Mock LLM only (provider seam exists; no live key path wired in UI).
- Polling rather than websockets for run updates (runs complete in-request today).
- No multi-user auth, RBAC, or encryption at rest beyond OS file permissions.
- Single-node SQLite — not multi-writer production topology.

## Security considerations

- Synthetic data only; still treat uploads as untrusted input (Zod validation).
- No secrets in repo; `.env` gitignored.
- Production would require authn/authz, audit log immutability controls, rate limits, and malware scanning for document binaries (metadata-only here).

## Productionisation

- Swap SQLite → managed Postgres; keep the same aggregates.
- Persist immutable append-only audit events.
- Replace mock LLM behind the same contracts; keep **RecommendationPolicy** as a validator.
- Add auth, case assignment, SLA timers, and SIEM export.
- Separate “decision service” from any system that can execute **Action**s (kill-switch).

## Increasing autonomy safely

1. Shadow mode — agents run, humans always decide (mode 1).
2. Exception-only auto-accept for clean Approve (mode 2) — shipped.
3. Widen auto-accept only with measured human/agent disagreement rates and immutable audit.
4. **Action** execution behind a separate change-controlled service, never inside agent code.

## AI development tools & personal decisions

**Tools used:** Cursor (Composer agent) for scaffolding and iteration; domain grilling + glossary skills to lock vocabulary before coding.

**Decisions made personally (with explicit confirmation in the design grill):**

- Aggregate split: **OnboardingCase** + **ReviewRun**
- **Recommendation** / **Decision** / **Action** separation
- Four agents + non-agent orchestrator; parallel fan-out then recommend
- Exception definition and autonomy ladder
- SQLite + custom TS orchestrator + mocked LLM (see ADRs)
- REST + polling UI; seed personas + JSON upload
- Policy module as hard gates over any model proposal
