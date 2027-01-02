# AGENTS.md

Rules for AI assistants and contributors.

## Product Test

DevDay helps people remember what they practised. Before adding anything, check that it serves the loop: attempt → record → review → recall. Scope and order are in [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md).

## Working Rules

- Make the smallest complete change. No unrelated refactoring.
- "Proposed" in the docs means not built. Check the code before relying on it.
- Ask before changing the schema, datasource or DDL settings, or adding a dependency.
- Never delete or recreate existing tables or data.
- Never copy secrets into code, docs or logs.
- Update the docs in the same change as the behaviour.
- Explain the design choice and its trade-off, so the owner learns and can defend it.

## Frontend (`frontend/`)

- React, plain JS/JSX, Bootstrap. No router or TypeScript unless asked.
- All API calls go through `src/api/api.js` and `customAxios.js`. Keep auth header attachment and `401` handling in `customAxios.js`.
- Follow [docs/DESIGN.md](docs/DESIGN.md) tokens and reuse `src/components/ui/` primitives (no gradients, emoji, or unconfirmed deletes).
- Show loading, empty and error states, and block double submission.

## Backend (`backend/`)

- Controller → Service → Repository for new work.
- New endpoints use DTOs, `@Valid` and one consistent error format.
- Multi-step writes are `@Transactional`.
- Keep scheduling logic free of database and clock calls.
- Take user identity from the authenticated JWT principal, never from request bodies, and do not expose `User` or `passwordHash` in API responses.

## Done Means

- Behaviour matches the requirements, including failure cases.
- New logic has tests.
- These pass: `npm run lint` and `npm run build` in `frontend/`; `./mvnw compile` and relevant tests in `backend/`. The full context test needs a database.
