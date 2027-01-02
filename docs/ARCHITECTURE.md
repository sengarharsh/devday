# Architecture

## Current System

```text
React (state-based navigation)
  -> src/api/api.js -> customAxios.js
  -> HTTP/JSON
Spring Boot controllers -> services -> JPA repositories
  -> Supabase PostgreSQL
```

- All five controllers (`AuthController`, `DSAController`, `BrainDumpController`, `TaskController`, `ActivityController`) follow Controller → Service → Repository.
- All endpoints use request/response DTOs (`RegisterRequest`, `LoginRequest`, `AuthResponse`, `Task*`, `Activity*`, `DSA*`, `BrainDump*`, `ApiErrorResponse`). JPA entities are never returned directly.
- Filtering, streaks, summaries, and Dashboard's Unsolved Questions list are computed in the browser from existing API responses.
- UI primitives live in `src/components/ui/` and visual tokens in `src/index.css` (see [DESIGN.md](DESIGN.md)). Brain Dump remains in main navigation.

## Current Auth & Security Architecture (backend and frontend implemented)

- **Backend:** Spring Security with `spring-boot-starter-security-oauth2-resource-server`, `SessionCreationPolicy.STATELESS`, CSRF/HTTP Basic/form login disabled, and `BCryptPasswordEncoder` (no custom JWT filter).
- **Authorization:** `POST /api/auth/register`, `POST /api/auth/login`, and `GET /actuator/health/**` are public. All other `/api/**`, `/actuator/**`, and unmatched routes require authentication. Custom JSON `AuthenticationEntryPoint` (`401` with `WWW-Authenticate: Bearer`) and `AccessDeniedHandler` (`403`) match `ApiErrorResponse`.
- **JWT:** `JwtService` issues HS256 tokens (`iss=devday-backend`, `sub`/`email`, `userId`, `userName`, `iat`, `exp` defaulting to 24h via `app.jwt.expiration-seconds`) and rejects null/non-positive `userId`. `SecurityConfig` requires a ≥32-byte key and validates HS256 signature, `exp`/`nbf`, `iss`, and positive numeric `userId`.
- **Registration & login:** `AuthService.register` is `@Transactional`, calls `saveAndFlush`, maps `DataIntegrityViolationException` races to `409 Conflict`, and issues a JWT immediately so register and login return the same `AuthResponse`.
- **Principal, ownership & safety:** `JwtAuthenticationConverter` sets `principalClaimName("userId")`. Controllers extract `userId` safely via `JwtService.requireUserId(jwt)`. Write methods are `@Transactional`; creates verify the user still exists (`findById`, returning `401` if deleted); reads/updates/deletes scope via `findByUserId...` / `findByIdAndUserId` (returning `404` when missing or unowned). Domain entities exclude `user` from JSON and Lombok `toString`/`equals`/`hashCode`, and `User.passwordHash` is excluded from JSON and `toString`.
- **Error handling:** `GlobalExceptionHandler` (`@RestControllerAdvice`) returns `ApiErrorResponse` for `400`, `401`, `403`, `404`, `405`, `409`, and sanitized `500` responses (logging unexpected exceptions server-side only).
- **CORS:** Centralized in `SecurityConfig` (`http://localhost:5173`, `http://localhost:3000`, `allowCredentials=true`, `Authorization` allowed and exposed). `@CrossOrigin(origins = "*")` has been removed from domain controllers.
- **Frontend auth flow:** `AuthProvider` (`src/context/AuthProvider.jsx`) restores the session synchronously from `localStorage` (`src/utils/authStorage.js`), validates JWT `exp` before rendering, syncs changes across tabs via the `storage` event, and gates `App.jsx` so `Layout` (keyed by `user.id`) only mounts when authenticated. `customAxios.js` reads `VITE_API_BASE_URL` (defaulting to `http://localhost:8080`), attaches `Authorization: Bearer <token>` on non-auth requests, checks expiry before sending, and clears the session on `401` via a registered handler (avoiding loops and leaving login `401` errors on the form). `api.js` exposes `registerUser` and `loginUser`; `Navbar.jsx` displays the signed-in user and triggers `logout()`.

## Target Design for the Revision Loop

```text
DueToday / AttemptForm
  -> api.js
ReviewController -> ReviewService (@Transactional)
                      |-- ReviewScheduler (pure logic, no database)
                      |-- DSAAttemptRepository
                      `-- DSARepository
```

| Decision | Reason |
|---|---|
| Keep attempts as history | Mistakes and progress need more than a checkbox |
| Store the next review date on the question | "Due today" stays a simple query |
| Scheduler receives the dates as input | Every rule can be tested without a database or clock |
| Fixed intervals first | Easy to explain and debug; change them when real use shows why |
| The server decides dates and stages | Clients cannot set or corrupt the schedule |
| One application time zone for "today" | Avoids reviews shifting on a UTC server; per-user zones later |
| Request and response DTOs for new endpoints | New contracts do not expose entities |

## Open Decisions

- Hosting provider.
- Whether/when to add Google OAuth (table `app_users.password_hash` is nullable for compatibility; no OAuth flow exists).

*(Resolved in code: stateless HS256 JWT via Spring Security OAuth2 Resource Server; `POST /api/auth/register` returns a JWT immediately; frontend stores the JWT and safe user info in `localStorage`.)*

## Known Issues

| Issue | When to fix |
|---|---|
| Plaintext database password and fallback JWT secret in `application.properties` | Rotate/remove and supply via required environment variables (no fallback default) |
| No migration tool (e.g. Flyway) or baseline SQL scripts in repo (`ddl-auto=validate` and `show-sql=false` are already set) | Add and baseline migrations before Phase 1 schema changes |
| `localStorage` JWT storage is readable by same-origin JS (XSS risk) | Revisit with `HttpOnly` cookies before broad public rollout if needed |
| Hardcoded CORS origins (`localhost:5173`, `localhost:3000`) | Before deployment (Phase 2) |
| Frontend `npm run lint` / `npm run build` and backend `./mvnw.cmd test` not yet run in this environment; MockMvc security tests need `spring-security-test` (not yet approved in `pom.xml`) | Run locally now; add MockMvc tests before deployment |
| Deleted user with unexpired JWT returns `401` on creates, but `[]`/`404` on reads/updates/deletes (no token revocation / `existsById` check on reads) | Minor / if account deletion is added |
| `User` has no `enabled` flag; `UNIQUE (email)` is case-sensitive at DB level | Minor / if account disabling or direct SQL writes are needed |
| `BrainDumpService.getAllBrainDumps` uses `findByUserId` without `createdAt` desc ordering (frontend sorts client-side) | Minor |
| `TaskService.getTaskById` and `ActivityService.getActivityById` have no controller endpoints | Minor / leave until needed |
| `DSAResponse` has no `completedAt` field (`Dashboard` no longer substitutes `createdAt` and shows `"—"` / `"Solved date unavailable"` when absent; `DSADashboard` still falls back to `createdAt`) | Phase 1, using attempts |
