# Database

Supabase PostgreSQL, schema `public`. No migration tool (e.g., Flyway) or SQL migration scripts exist in the repository. `spring.jpa.hibernate.ddl-auto=validate` and `spring.jpa.show-sql=false` are configured.

## Current Schema (ownership migration applied and verified)

Supabase `public` schema. Every table has an identity primary key `id bigint`. `app_users`, `user_id` columns, foreign keys, `NOT NULL` constraints, and indexes have been applied and verified manually (per owner confirmation).

| Table | Entity | Columns besides `id` |
|---|---|---|
| `app_users` | `User` | `email` (varchar, not null, unique; normalized lowercase/trimmed in code); `password_hash` (varchar, nullable for future Google OAuth); `user_name` (varchar, nullable); `created_at` (timestamp, not updatable); `updated_at` (timestamp). No `enabled` or OAuth provider columns exist yet. |
| `tasks` | `Task` | `title`, `skill` (varchar); `status` (varchar, not null, default `PENDING`; enum `TaskStatus`: `PENDING`, `IN_PROGRESS`, `COMPLETED`); `daily_task` (boolean, not null); `created_at`, `completed_at` (timestamp); `user_id` (bigint, FK → `app_users(id)`, `NOT NULL`). Legacy `completed` (boolean, nullable, default `false`) retained temporarily. |
| `activities` | `Activity` | `type`, `title`, `topic` (varchar); `duration` (integer); `notes` (text); `created_at` (timestamp); `user_id` (bigint, FK → `app_users(id)`, `NOT NULL`) |
| `dsa` | `DSA` | `title`, `topic`, `difficulty` (varchar); `question_number` (integer); `problem_statement`, `notes` (text); `status` (varchar, not null, default `NEW`; enum `DSAStatus`: `NEW`, `IN_PROGRESS`, `SOLVED_WITH_HINT`, `SOLVED`); `bookmarked` (boolean, not null); `created_at` (timestamp); `user_id` (bigint, FK → `app_users(id)`, `NOT NULL`). Legacy `completed` (boolean, nullable, default `false`) retained temporarily. |
| `brain_dumps` | `BrainDump` | `content` (text); `created_at` (timestamp); `user_id` (bigint, FK → `app_users(id)`, `NOT NULL`) |

All four domain relationships are unidirectional `@ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "user_id", nullable = false)`. Note: `UNIQUE (email)` is case-sensitive at the database level and relies on lowercase normalization in `User.java` / `AuthService.java`.

## Proposed for Phase 1 (not applied, needs approval)

```sql
ALTER TABLE public.dsa
  ADD COLUMN review_stage   smallint CHECK (review_stage BETWEEN 0 AND 4),
  ADD COLUMN next_review_on date;

CREATE TABLE public.dsa_attempts (
  id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  dsa_id           bigint NOT NULL REFERENCES public.dsa(id) ON DELETE CASCADE,
  attempted_at     timestamp NOT NULL,
  result           varchar(20) NOT NULL
                   CHECK (result IN ('SOLVED', 'SOLVED_WITH_HELP', 'FAILED')),
  mistake          text,
  key_insight      text,
  duration_minutes integer CHECK (duration_minutes > 0)
);

CREATE INDEX idx_dsa_attempts_dsa_id ON public.dsa_attempts (dsa_id);
CREATE INDEX idx_dsa_next_review_on ON public.dsa (next_review_on);
```

`review_stage` 0 to 4 means 1, 3, 7, 14 and 30 days. Both new columns are nullable, so existing rows stay valid. `dsa_attempts` inherits ownership through `dsa_id` → `dsa.user_id`.

## Safe Change Process

1. Back up the database.
2. Keep `spring.jpa.hibernate.ddl-auto=validate` (already configured).
3. Add a migration tool (Flyway is the suggestion) and baseline the current schema.
4. Test the migration on a copy, then apply it.

Phase 2's `app_users` table, `user_id` columns, foreign keys, `NOT NULL` constraints, and indexes have been applied and verified manually, and `ddl-auto=validate` is already set. Next DB hardening step: back up and baseline a migration tool (e.g., Flyway) before adding Phase 1 tables.
