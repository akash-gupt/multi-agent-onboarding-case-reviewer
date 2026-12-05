# Mocked LLM with RecommendationPolicy validation

Default AI behaviour is a **deterministic mock** keyed by case fixtures, with **RecommendationPolicy** applied (and validated) in TypeScript. That guarantees reproducible demos and tests without API keys or flaky model output.

**Considered Options**: Live LLM provider from day one (richer language, non-deterministic, needs keys/network). The mock implements the same input/output contracts so a real provider can be swapped behind the seam; policy checks still gate invalid Approve/Reject/Refer results.
