# Design System

Single visual system for DevDay, defined once as CSS custom properties and Bootstrap overrides in `frontend/src/index.css` (with fonts loaded in `frontend/index.html`).

## Colors

| Role | Token | Value |
|---|---|---|
| Page background | `--dd-bg` | `#F6F7F5` |
| Surface (panels, inputs, top bar) | `--dd-surface` | `#FFFFFF` |
| Divider / panel border | `--dd-divider` | `#DDE2DF` |
| Input border | `--dd-border-input` | `#7D8983` |
| Primary text | `--dd-text` | `#17211D` |
| Muted text | `--dd-muted` | `#55615B` |
| Accent (primary action, active nav, focus) | `--dd-accent` | `#0B6B4F` |
| Highlight background (notices, notes, saved state) | `--dd-highlight-bg` | `#FDF3DC` |
| Danger (destructive actions, errors) | `--dd-danger` | `#A63A2B` |

Hover and subtle tint variants (`--dd-accent-hover`, `--dd-accent-tint`, `--dd-accent-border`, `--dd-highlight-border`, `--dd-danger-hover`, `--dd-danger-tint`, `--dd-danger-border`) derive strictly from those colors. No gradients, no emoji, and no rainbow stat colors. All text/background pairs maintain at least 4.5:1 contrast.

## Typography

- **UI text:** `IBM Plex Sans` (`--dd-font-sans`), falling back to `system-ui, -apple-system, "Segoe UI", sans-serif`.
- **Dates, counts, durations, question numbers:** `IBM Plex Mono` (`--dd-font-mono`, `tabular-nums`), falling back to `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`.

## Geometry, Borders, and Spacing

- **Radius:** `6px` for controls (`--dd-radius-control`), `10px` for panels (`--dd-radius-panel`).
- **Elevation:** `1px` borders only; no heavy shadows (Bootstrap `.card`, `.btn`, `.form-control`, `.form-select`, and `.modal-content` shadows are cleared).
- **Spacing scale:** `4, 8, 12, 16, 24, 32, 48` (`--dd-space-1` through `--dd-space-7`).
- **Focus:** `2px solid #0B6B4F` with `2px` offset on `:focus-visible`.

## Shared Components

Reusable primitives live in `frontend/src/components/ui/`:

- `PageHeader` — page title (`h1`), subtitle, and one primary action slot.
- `Panel` — bordered white surface with optional header/meta/actions and `flush` edge-to-edge list mode.
- `StatLine` — compact hairline-separated metric row (`IBM Plex Mono` values).
- `ListRow` — hairline-separated row (static `<div>` or semantic `<button>` when `onClick` is set).
- `EmptyState` — next-step guidance with an optional working action button.
- `ErrorBanner` — `danger` alert (`role="alert"`) with optional `Retry`, or `notice` banner (`#FDF3DC`, `role="status"`).
- `Modal` — accessible dialog (`role="dialog"`, `aria-modal`, `Escape` and backdrop close, focus restoration).
- `ConfirmDialog` — delete confirmation built on `Modal`.
- `KanbanBoard` — presentational drag-and-drop board with column drop targets and horizontal scroll on narrow viewports (status mappings and API mutations stay in the caller).

DSA list screens additionally share `frontend/src/pages/dsa/QuestionFilterBar.jsx` and `QuestionList.jsx`. Status and difficulty badge classes live in `frontend/src/utils/statusHelpers.js`.

## Screen Rules

- **Auth (`Login`, `Register`):** Centred `400px` panel on `#F6F7F5`, visible labels, inline validation, `#FDF3DC` session-expiry notice, `#A63A2B` API error banner, disabled submitting state.
- **Shell (`Navbar`, `Sidebar`, `Layout`):** Sticky top bar with brand mark, compact current date (`IBM Plex Mono`), Quick Add (`+`) dropdown reusing `TaskModal`, `AddQuestionModal`, and `ActivityForm`, and a compact profile dropdown holding the signed-in name, email, and `Logout`. Five sidebar items in order (`Dashboard`, `Tasks`, `DSA`, `Activity`, `Brain Dump`) as semantic `<button>` controls with quiet left-accent active state. Collapses to a slide-over drawer below `768px`.
- **Dashboard:** Four separate metric cards (`Tasks`, `DSA Problems`, `Learning Time`, `Current Streak`) with comfortable padding, followed by a prominent two-column `Today's Focus` panel (`Pending Tasks` showing all non-completed tasks with `Daily` badges and `Unsolved DSA Questions`, up to four rows each), then a tabbed `Learning Overview` panel (`Today's Activity` default, `Activity Breakdown`, `DSA Overview`). Clicking `Current Streak` opens `ActivityHeatmapModal` (reusing `Modal` with `size="xl"`): summary `StatLine`, 53-week local-date `Calendar` heatmap (count = sessions, intensity = minutes via `#0B6B4F` ramp), and a `By hour` session-count matrix with keyboard navigation, legend, and live readout.
- **Tasks:** Compact `StatLine`, Board/List switch (Board default; maps `PENDING` → `To do`, `IN_PROGRESS` → `In progress`, `COMPLETED` → `Done` via equal-height `KanbanBoard` columns), underline List tabs (`Active`, `Completed Today`, `History`), Active status + created-date filters (including `Yesterday`, rolling 3/7/15/30 days, and `Custom date`), row-based status selector and delete confirmation. No `(resets daily)` label.
- **DSA:** Five underline sub-tabs (`DSA Dashboard`, `Question List`, `DSA Coach`, `Solved Questions`, `Bookmarked Questions`). `Question List` offers a Board/List switch (Board default; keeps all four statuses separate: `To do`, `In progress`, `Solved with hint`, `Solved`). All three lists share `QuestionFilterBar`, `QuestionList`, difficulty labels, expandable problem/notes details, and delete confirmation. `DSA Coach` carries a `Not connected` notice banner.
- **Activity:** Compact `StatLine`, underline `Today` / `Past` tabs, date-grouped vertical timeline with mono timestamps/durations and delete confirmation.
- **Brain Dump:** Writing form first, readable newest-first note list with mono timestamps and delete confirmation.

## Cross-Screen Requirements

- Handle loading, empty (with next action), error (with `Retry`), and populated states.
- Disable controls during saves and deletes; confirm before deleting.
- Label every input (visible label or `.dd-sr-only`) and support keyboard operation at `390px`, `768px`, and `1440px`.
