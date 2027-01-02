# Requirements

## Problem

People preparing for interviews solve many problems but cannot reproduce them weeks later. A "solved" checkbox hides this.

## Principles

- The home screen answers one question: what should I do now?
- Logging an attempt takes under a minute.
- Recall comes before reading.
- Anything that can be derived from an attempt is not typed again.

## Built Today

- **DSA:** create, edit, delete, status (`NEW`, `IN_PROGRESS`, `SOLVED_WITH_HINT`, `SOLVED`) and bookmark toggles, search and filters. Title and problem statement are required in the UI.
- **Tasks:** create, status (`PENDING`, `IN_PROGRESS`, `COMPLETED`) with server-managed `completedAt`, delete, history.
- **Activity:** create, delete, daily summaries, streak.
- **Brain Dump:** create, list, delete. Stays in navigation.
- **Placeholders:** DSA Coach returns a fixed placeholder reply and is labelled as not connected.
- **UI & confirmations:** Redesigned around `docs/DESIGN.md` with shared primitives, accessible forms, responsive drawer navigation, Navbar date/Quick Add/profile dropdowns, delete confirmations, and a balanced Dashboard (four metric cards, `Today's Focus`, and tabbed `Learning Overview`).
- **Authentication (backend + frontend implemented):** `POST /api/auth/register` and `POST /api/auth/login` with BCrypt hashing, transactional duplicate-email handling, HS256 JWT issuing and validation (signature, `exp`/`nbf`, `iss=devday-backend`, and positive `userId`), enforced auth on all non-auth `/api/**` routes and non-health `/actuator/**` endpoints, validated request/response DTOs with `user_id` ownership isolation, defense-in-depth `@JsonIgnore`/Lombok excludes, and unified JSON error responses (`GlobalExceptionHandler`). Frontend uses `AuthProvider`/`useAuth`, `localStorage`-backed JWT persistence with expiry checks, `VITE_API_BASE_URL` and Bearer/`401` interceptors in `customAxios.js`, Login/Register screens, authenticated workspace gating, and Navbar user info with logout. Automated test/lint/build verification in this environment is still pending.

## Phase 1: Revision Loop (weeks 1–2)

**Log an attempt** on any question:

| Field | Rule |
|---|---|
| Result | Required: `SOLVED`, `SOLVED_WITH_HELP` or `FAILED` |
| Mistake | Required unless `SOLVED` |
| Key insight | Optional |
| Minutes spent | Optional, positive |

**Schedule the review.** Intervals are 1, 3, 7, 14 and 30 days.

| Case | Effect |
|---|---|
| First attempt, any result | Start at 1 day |
| `FAILED` | Back to 1 day |
| `SOLVED_WITH_HELP` | Repeat the current interval |
| `SOLVED`, when due or overdue | Move to the next interval (maximum 30) |
| `SOLVED`, before it is due | No change to stage or date |

The new date counts from the day of the attempt. `SOLVED` and `SOLVED_WITH_HELP` also mark the question completed.

**Due Today**
- Lists questions with a review date of today or earlier, oldest first.
- Hides notes, past mistakes and insights until the user chooses to reveal them.
- Shows an empty state that suggests an unattempted question.

**Done when**
- Each row of the scheduling table has a passing unit test.
- The attempt and the new review date are saved together or not at all.
- Existing questions and data are unchanged. They enter the schedule on their first attempt.
- Deleting a question removes its attempts, after a confirmation.

Also in this phase: make problem statement optional, so adding a question is quick. Brain Dump stays in navigation.

## Phase 2: Ready for Others (weeks 3–4)

Auth and ownership work has started in the backend ahead of Phase 1 (the revision loop above is still unbuilt). Current state of each requirement:

- Login, with every record owned by one user. Existing data goes to the owner's account. *(Backend, Supabase ownership migration, and frontend login/register/logout flow are implemented.)*
- A user can never read or change another user's data, proven by tests. *(Backend enforces JWT auth and `userId` scoping with DTOs and `404` on unowned records; unit tests are added, but test execution and MockMvc security integration tests remain.)*
- Input validation and one consistent error format. *(Implemented in backend via request DTOs, `@Valid`, and `GlobalExceptionHandler` returning `ApiErrorResponse`.)*
- Secrets in environment variables, CORS limited to the frontend's address, SQL logging off. *(`spring.jpa.show-sql=false` and `spring.jpa.hibernate.ddl-auto=validate` are configured; plaintext DB password and fallback JWT secret still exist in `application.properties` and must move to env vars without defaults; CORS currently hardcodes `localhost:5173`/`3000`.)*
- Deployed with database backups. *(Not implemented.)*

## Phase 3: Trial (weeks 5–6)

Give it to 5 people who are preparing for interviews, for 14 days.

**Continue** if you and at least 2 of them log an attempt in the second week. Otherwise, write up what you learned and stop adding features.

## Later, Only If the Trial Passes

1. Weak topics: share of attempts not `SOLVED` per topic, last 30 days, minimum 3 attempts.
2. Activity and streak filled in from attempts.
3. LeetCode import.
4. AI coach that uses your past mistakes.

## Not Doing

Social features, leaderboards, a mobile app, a problem bank or code editor, and new work on Tasks, Activity or Brain Dump.
