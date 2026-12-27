# API

JSON over HTTP. **JWT authentication is enforced end-to-end:** `POST /api/auth/register` and `POST /api/auth/login` (plus `GET /actuator/health/**`) are public. All other `/api/**` endpoints, other `/actuator/**` endpoints, and unmatched routes require `Authorization: Bearer <token>` (HS256, `iss=devday-backend`, valid `exp`/`nbf`, positive `userId`). Missing, malformed, invalid, or expired tokens return `401`. Frontend requests attach `Authorization: Bearer <token>` and handle `401` centrally in `src/api/customAxios.js`.

## Current Endpoints

### Authentication (backend and frontend wired)

| Method | Path | Request DTO | Success | Notes |
|---|---|---|---|---|
| `POST` | `/api/auth/register` | `@Valid RegisterRequest` (`email`, `password` 6–72 chars, `userName`) | `201 Created` (`AuthResponse` with HS256 `token`) | Public. Transactional; normalizes email; `409` if email exists (including concurrent races); `400` on invalid/null input |
| `POST` | `/api/auth/login` | `@Valid LoginRequest` (`email`, `password`) | `200 OK` (`AuthResponse` with HS256 `token`) | Public. Normalizes email; `401` on invalid credentials or passwordless account; `400` on invalid/null input |

No logout endpoint (stateless JWT) or Google OAuth endpoint exists.

### Domain Resources (authentication required)

| Resource | Endpoints |
|---|---|
| Tasks | `GET`, `POST /api/tasks` · `PUT`, `DELETE /api/tasks/{id}` |
| Activities | `GET`, `POST /api/activities` · `DELETE /api/activities/{id}` |
| DSA | `GET`, `POST /api/dsa` · `GET /api/dsa/bookmarked` · `GET /api/dsa/solved` · `GET`, `PUT`, `PATCH`, `DELETE /api/dsa/{id}` |
| Brain Dumps | `GET`, `POST /api/brain-dumps` · `DELETE /api/brain-dumps/{id}` |

- Create returns `201`, delete returns `204`, other successes `200`.
- Each domain endpoint extracts `userId` safely via `JwtService.requireUserId(jwt)` and scopes queries/writes to that user via its service (request-body user IDs are ignored). Creating a record with a JWT for a deleted user returns `401`.
- Missing or unowned records return `404` using the consistent `ApiErrorResponse` JSON format (`timestamp`, `status`, `error`, `message`, `fieldErrors`). Validation errors return `400` (with `fieldErrors`), unauthenticated requests `401`, forbidden `403`, duplicate/conflict `409`, wrong method `405`, and unexpected errors `500` without internal details.
- DSA lists are newest first (`createdAt` desc). Task, Activity, and Brain Dump lists are currently returned unordered (`BrainDumpService.getAllBrainDumps` calls `findByUserId`; the frontend sorts Brain Dumps client-side).
- `PATCH /api/dsa/{id}` accepts `DSAStatusRequest` (`status` and/or `bookmarked`, both optional).
- `GET /api/dsa/solved` returns questions whose `status` is `SOLVED` or `SOLVED_WITH_HINT`, ordered newest first.
- `Task` completion timestamps (`completedAt`) are managed exclusively by the server: set when entering `COMPLETED`, preserved while staying `COMPLETED`, and cleared when moving back to `PENDING` or `IN_PROGRESS`. Daily tasks follow the same lifecycle (no automatic reset).
- `TaskService.getTaskById` and `ActivityService.getActivityById` exist in services but have no `GET /{id}` endpoints.

| DTO | Fields |
|---|---|
| `AuthResponse` | `token`, `id`, `email`, `userName` |
| `ApiErrorResponse` | `timestamp`, `status`, `error`, `message`, `fieldErrors` |
| `TaskRequest` | `title` (required, ≤255), `skill` (≤255), `status` (`PENDING` \| `IN_PROGRESS` \| `COMPLETED`; defaults to `PENDING` on create, preserved if omitted on update), `dailyTask` |
| `TaskResponse` | `id`, `title`, `skill`, `status`, `dailyTask`, `completedAt`, `createdAt` |
| `ActivityRequest` | `type` (required, ≤255), `title` (required, ≤255), `topic` (≤255), `duration` (required, >0), `notes` |
| `ActivityResponse` | `id`, `type`, `title`, `topic`, `duration`, `notes`, `createdAt` |
| `DSARequest` | `title` (required, ≤255), `questionNumber` (>0 if set), `topic` (≤255), `difficulty` (≤50), `problemStatement`, `notes`, `status` (`NEW` \| `IN_PROGRESS` \| `SOLVED_WITH_HINT` \| `SOLVED`; defaults to `NEW` on create, preserved if omitted on update), `bookmarked` |
| `DSAStatusRequest` | `status` (optional `DSAStatus`), `bookmarked` (optional boolean) |
| `DSAResponse` | `id`, `title`, `questionNumber`, `topic`, `difficulty`, `problemStatement`, `notes`, `status`, `bookmarked`, `createdAt` |
| `BrainDumpRequest` | `content` (required) |
| `BrainDumpResponse` | `id`, `content`, `createdAt` |

No endpoint returns JPA entities directly; `User`, `passwordHash`, and lazy `user` associations are never serialized.

## Proposed for Phase 1 (not built)

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/dsa/{id}/attempts` | Save an attempt and reschedule (`201`) |
| `GET` | `/api/dsa/{id}/attempts` | Attempt history, newest first |
| `GET` | `/api/reviews/due` | Questions due today or overdue, oldest first |

Request:

```json
{
  "result": "SOLVED_WITH_HELP",
  "mistake": "Forgot to handle duplicates",
  "keyInsight": "Store value to index while scanning",
  "durationMinutes": 25
}
```

Response:

```json
{
  "attemptId": 12,
  "questionId": 1,
  "attemptedAt": "2026-12-26T18:30:00",
  "reviewStage": 1,
  "nextReviewOn": "2026-12-29"
}
```

- Invalid input returns `400`; an unknown or unowned question returns `404`.
- The server sets `attemptedAt`, `reviewStage` and `nextReviewOn`. Existing `POST`, `PUT` and `PATCH` must not change the review fields.
- New endpoints must scope access to the authenticated JWT `userId` and return DTOs.
- Frontend calls go through helpers in `api.js`.
