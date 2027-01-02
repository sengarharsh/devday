# DevDay

**DevDay tells you what to revise today, and why you got it wrong last time.**

For students and junior developers preparing for coding interviews, who solve problems and then forget them.

## The Core Loop

1. **Attempt** a DSA question.
2. **Record** the result, your mistake and the key insight.
3. **Get it back** when it is due for review.
4. **Recall** the approach before seeing your notes.

Features that do not strengthen this loop wait.

## Status

| Area | State |
|---|---|
| DSA question tracker | Built (user-scoped, authenticated) |
| Tasks, Activity log, Dashboard | Built, frozen (user-scoped, authenticated) |
| Brain Dump | Built, stays in navigation (user-scoped, authenticated) |
| Attempt history and "Due Today" | **Planned (next in Phase 1)** |
| Login and per-user data | **Implemented** (backend + frontend auth + DB ownership complete; automated test execution & deployment hardening remain) |
| AI coach | Placeholder only, deferred |

Authentication is implemented end-to-end in code, and `ddl-auto=validate` / `show-sql=false` are configured. Remaining deployment hardening (move DB credentials and `JWT_SECRET` out of `application.properties` with no fallback default, env-based CORS, backups) and automated test verification must finish before public deployment.

## Stack

React 19 + Vite · Spring Boot 4.1.1 (Java 21) · Supabase PostgreSQL

## Docs

- [Requirements](docs/REQUIREMENTS.md): what we are building and how we judge it
- [Architecture](docs/ARCHITECTURE.md): design and known issues
- [Design](docs/DESIGN.md): colors, typography, spacing, shared components, and screen rules
- [API](docs/API.md): current and proposed endpoints
- [Database](docs/DATABASE.md): current and proposed schema
- [AGENTS.md](AGENTS.md): rules for changing the code
