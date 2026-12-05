# SQLite for the assessment database

We need a relational store with a seedable schema and zero operational overhead for a same-day demo. **SQLite** (via a TypeScript driver) wins over Postgres/MySQL because setup is a single file, migrations stay simple, and the domain model does not yet need concurrent multi-writer scale.

**Considered Options**: PostgreSQL (more “production-like,” heavier local setup); MySQL (same cost). We can swap to Postgres later by replacing the driver and connection string without changing aggregate shapes.
