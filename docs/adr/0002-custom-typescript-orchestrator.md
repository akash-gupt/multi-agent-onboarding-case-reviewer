# Custom TypeScript Orchestrator

The brief requires genuine task decomposition, typed hand-offs, termination conditions, and auditability. A **custom TypeScript Orchestrator** (explicit state machine + parallel analyst fan-out) makes those controls visible in code reviewers can read in minutes.

**Considered Options**: LangGraph / other agent frameworks (powerful, but hide control flow and add dependency weight). We keep a provider seam so a framework could replace the engine later without changing agent contracts.
