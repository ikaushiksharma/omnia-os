# Omnia OS — Feature Reference

A unified personal dashboard that pulls productivity (tasks, projects, notes, calendar, focus),
lifestyle (habits, watchlist), and communications (Gmail) into one workspace, with a Gemini-powered
assistant on top of it all.

This document describes every feature twice: **how the backend implements it** and **how the
frontend surfaces it**.

---

## 1. Architecture at a Glance

| Layer | Tech |
| --- | --- |
| Monorepo | Turborepo + Bun workspaces (`apps/*`, `packages/*`) |
| Backend | NestJS 11, Prisma 7 (PostgreSQL via `@prisma/adapter-pg`), Better Auth |
| Frontend | Next.js 16 (App Router), React 19, Tailwind CSS v4, TanStack Query v5, Zustand |
| Shared | `@repo/api-client` (typed fetch layer), `@repo/ui` (shadcn-style components), `@repo/typescript-config` |
| AI | Google Gemini (`gemini-2.5-flash`) for search, email triage, daily briefing |
| External | Gmail API, Google Calendar API, TMDB, Resend (email), Web Push (VAPID) |
| Tooling | Biome (lint + format), Husky (pre-commit format, pre-push build gate), Jest, Docker Compose (Postgres 16) |

```
apps/
  api/    NestJS REST API           → http://localhost:3000
  web/    Next.js app               → http://localhost:8000
packages/
  api-client/   typed API surface + shared QueryClient + IndexedDB persister
  ui/           shared component library, theme CSS, TipTap styles
  typescript-config/
```

### Request path

The browser never talks to the API cross-origin. `apps/web/next.config.ts` rewrites
`/api/:path*` → `${NEXT_PUBLIC_API_BASE_URL}/api/:path*`, so everything stays same-origin and
Better Auth's `SameSite=Lax` cookies work without CORS cookie workarounds.

### Response envelope

- **Success** — `ResponseInterceptor` wraps every controller return value as
  `{ success: true, data, timestamp }` and logs `METHOD url → Xms`.
- **Failure** — `GlobalExceptionFilter` returns
  `{ success: false, statusCode, message, timestamp, path }` and logs the stack.
- `apiFetch` in `packages/api-client/src/client.ts` unwraps the envelope, throws a typed `ApiError`,
  and redirects to `/auth/sign-in` on any `401`.

Global config: prefix `api` (auth routes excluded), `ValidationPipe` with
`whitelist: true, forbidNonWhitelisted: true`, CORS limited to `WEB_URL` + `localhost:8000`,
body parser disabled (required by Better Auth).

---

## 2. Authentication & Accounts

### Backend

- **Better Auth** mounted through `@thallesp/nestjs-better-auth` (`apps/api/src/auth/index.ts`).
- **Providers**
  - Email/username + password (`requireEmailVerification: false` — signup is social-first).
  - Google OAuth with `accessType: 'offline'` and extended scopes:
    `gmail.modify`, `gmail.send`, `calendar`, `calendar.events` — the same OAuth grant powers the
    Email and Calendar features.
  - GitHub OAuth.
- **Username plugin** (3–30 chars). A `databaseHooks.user.create.after` hook auto-derives a username
  from the display name (NFD-normalized, stripped to `[a-z0-9]`, max 12 chars) plus a random suffix,
  retrying up to 5 times on unique-constraint collisions.
- **Password hashing** — Scrypt via `oslo/password`, exported as `hashPassword` / `verifyPassword`
  so `UserService` and Better Auth share one algorithm.
- **Secure cookies** enabled only when `NODE_ENV=production && HTTPS_ENABLED=true`.
- **User endpoints** (`/api/user`)
  - `GET /has-password` — whether a credential account exists.
  - `PATCH /password` — set or change a password (current password required when one exists).

### Frontend

- `lib/auth-client.ts` — Better Auth React client with the username plugin; exports
  `signIn`, `signUp`, `signOut`, `useSession`.
- Route groups:
  - `(auth)` — `/auth/sign-in`, `/auth/sign-up`, `/auth/forgot-password`, `/auth/verify-email`.
  - `(protected)` — everything behind the app shell.
  - `(legal)` — `/privacy-policy`, `/terms-of-service`.
- Sign-in accepts **username + password** or **Google / GitHub** social buttons; a failed credential
  login explains that social-only accounts must set a password in Settings → Security.
- Sign-up is **social-only** (`signIn.social`).
- `Settings → Security` sets/updates a password so a social account gains username login.
- Sidebar footer has a Logout button that redirects to `/auth/sign-in` on success.

---

## 3. Dashboard & Daily Briefing

### Backend — `/api/dashboard`

| Endpoint | Purpose |
| --- | --- |
| `GET /` | Full dashboard payload; `?days=` (default 30, clamped) |
| `GET /activity` | Just the time series + trends for a different range |
| `GET /briefing` | AI daily briefing |

`DashboardService` (~635 lines) builds one aggregated payload from day buckets:

- **Day buckets** — per-day counts of `tasksCompleted`, `tasksCreated`, `focusMinutes`,
  `habitsCompleted`, `notesTouched`.
- **Tasks** — open/overdue/completed counts and highlights.
- **Agenda** — today's calendar events merged with tasks committed to My Day or due today.
- **Habits today**, with per-habit streak computation.
- **Focus** — today's sessions and totals.
- **Projects** — progress per board.
- **Watchlist** — library snapshot.
- **Derived** — trends (current vs. previous period with `deltaPercent`), a contribution heatmap
  (with per-metric breakdown and a 0–4 `level`), and an activity streak.

`BriefingService` gathers up to 5 urgent/due/My-Day tasks, 5 habits not yet completed today, and
3 unread urgent emails, then asks Gemini for a 1–2 sentence motivating summary. Without
`GEMINI_API_KEY` it falls back to a deterministic sentence ("2 task(s) need attention…"). The
greeting is time-of-day aware.

### Frontend — `/`

`components/dashboard/dashboard-view.tsx` composes:

- `hero` — greeting + AI briefing text
- `metric-tiles` — headline numbers with trend deltas
- `trend-chart` — Recharts line/area series with a range selector; the default range comes from the
  single dashboard payload, other ranges lazily fetch `/dashboard/activity`
- `activity-heatmap` — GitHub-style contribution grid
- `agenda-card`, `tasks-card`, `habits-card`, `focus-card`, `projects-card`, `notes-card`,
  `library-card`

---

## 4. Productivity

### 4.1 Projects & Kanban

**Backend — `/api/productivity/projects`** (`ProjectsService`, ~509 lines)

| Method | Route |
| --- | --- |
| GET / POST | `/` — list, create (creates default columns) |
| GET / PATCH / DELETE | `/:projectId` |
| POST | `/:projectId/columns`, `/:projectId/columns/reorder` |
| PATCH / DELETE | `/:projectId/columns/:columnId` |
| POST | `/:projectId/tasks` |
| PATCH | `/:projectId/tasks/:taskId`, `/:projectId/tasks/:taskId/move` |
| DELETE | `/:projectId/tasks/:taskId` |

Data model: `Project → Column → Task`, each with `position` for ordering; a column can be flagged
`isCompleted` (moving a task there completes it). Tasks carry `priority`, `dueDate`, `labels[]`,
`notes`, `isUrgent`, `isImportant`, `myDayDate`, `completedAt`, and recurrence fields.
Ownership is enforced by `assertProjectOwner` / `assertColumnOwner` / `assertTaskOwner`.

**Recurring tasks** — `recurrenceRule` (JSON) is interpreted by
`common/utils/recurrence.ts::calculateNextOccurrence`, supporting `daily | weekly | monthly` with an
`interval`, `daysOfWeek[]`, and `dayOfMonth` (clamped to the month's last day). Completing a
recurring task spawns the next instance, linked back via `recurrenceParentId`.

**Calendar push** — a task with a due date is mirrored into Google Calendar as a `[Task] …` all-day
event through `CalendarService.pushTaskToCalendar` (upsert by `taskId`, failures logged not thrown).

**Frontend** — `/productivity/projects` and `/productivity/projects/[projectId]`

- `kanban-board.tsx` — full drag-and-drop board via `@dnd-kit` with both
  `horizontalListSortingStrategy` (columns) and `verticalListSortingStrategy` (cards),
  inline add-task, inline column rename, and optimistic reordering.
- `task-detail-modal.tsx` — priority, due date, labels, notes, recurrence.
- `task-list-view.tsx` and `task-calendar-view.tsx` — alternate renderings of the same board.

### 4.2 Todo — My Day, Inbox, Matrix, Backlog

**Backend — `/api/productivity/todo`**

| Route | Purpose |
| --- | --- |
| `GET /my-day` | Tasks committed to today (`myDayDate`) |
| `GET /my-day/suggestions` | Candidates worth pulling into today |
| `GET /matrix` | Eisenhower buckets from `isUrgent` × `isImportant` |
| `GET /backlog` | Everything not scheduled |
| `GET /calendar` | Tasks with due dates, for calendar rendering |
| `GET /tasks` / `POST /tasks` | Inbox tasks / quick-add |
| `GET /completed` | Recently completed |

Quick-add tasks land in a **hidden Inbox project** created on demand by `getOrCreateInbox`, so a
user can capture a task without picking a board.

**Frontend** — `/productivity/todo`

- Tabbed shell: **My Day** and **Priority Matrix**.
- `quick-add-bar.tsx` — one-line capture.
- `my-day-view.tsx` — today's list with completion toggles.
- `add-from-backlog-sheet.tsx` — pull suggestions/backlog into My Day.
- `eisenhower-matrix.tsx` — four-quadrant urgent/important grid.
- `recurrence-picker.tsx`, `task-edit-sheet.tsx` — full task editing in a side sheet.

### 4.3 Notes

**Backend — `/api/productivity/notes`**

| Route | Purpose |
| --- | --- |
| `POST /`, `GET /`, `GET /:id`, `PATCH /:id`, `DELETE /:id` | CRUD |
| `PUT /:id/links` | Replace this note's outgoing links (validates targets belong to the user) |
| `GET /:id/backlinks` | Notes linking *to* this note |
| `GET /graph` | `{ nodes, edges }` for the whole note graph |

Content is stored as **TipTap JSON** (`Json` column) with a `tags[]` array. `NoteLink` is a
self-referencing join table with a `(sourceNoteId, targetNoteId)` unique constraint.

**Frontend** — `/productivity/notes` and `/productivity/notes/[noteId]`

- Rich TipTap 3 editor: StarterKit plus tables, task lists, text align, highlight, color, links,
  emoji, subscript/superscript, underline, placeholder, and `code-block-lowlight` syntax
  highlighting.
- **Wikilinks** — `[[note-id]]` syntax is extracted from the TipTap JSON on save and synced via
  `PUT /:id/links`; backlinks are shown on the note.
- **Inline math** — `math-eval.tsx` is a custom ProseMirror plugin using `mathjs`: it evaluates
  expressions per line as decorations and supports variable assignment (`x = 5`) carried forward in
  scope, Soulver-style.
- `note-graph.tsx` — visual graph of notes and their links.

### 4.4 Calendar

**Backend — `/api/productivity/calendar`**

- `POST /sync` — pulls the next **14 days** from the user's `primary` Google Calendar
  (`singleEvents: true`, ordered by start) and upserts each into `CalendarEvent` keyed by
  `googleEventId`. All-day events are detected by the absence of `start.dateTime`.
- `GET /events` — cached events in the next 14 days.
- OAuth tokens are read from the Better Auth `Account` row; the client's `tokens` event persists
  refreshed access tokens back to the DB automatically.

**Frontend** — `/productivity/calendar`: month/agenda rendering of synced Google events merged with
due-dated tasks, plus a manual **Sync** button.

### 4.5 Focus (Pomodoro)

**Backend — `/api/productivity/focus`**

| Route | Purpose |
| --- | --- |
| `POST /start` | Start a session (`work` / `short_break` / `long_break`, optional `taskId`) |
| `POST /:id/end` | End it; `durationSeconds` computed server-side |
| `GET /history` | Recent sessions (`?limit=`) |
| `GET /daily-stats` | Today's `totalFocusSeconds`, `completedPomodoros` (≥25 min work sessions), `sessionCount` |

**Frontend** — `/productivity/focus`: `pomodoro-timer.tsx` with 25/5/15-minute presets, play / pause /
stop, optional task association pulled from My Day, and daily stats that refetch every 60 s.

---

## 5. Lifestyle

### 5.1 Habit Tracker

**Backend — `/api/lifestyle/habits`**

- `POST /`, `GET /`, `GET /:id`, `PATCH /:id`, `DELETE /:id`
- `POST /:id/logs` — log a day as `completed | skipped | failed`, with an optional numeric `value`
  and `note`.

`Habit` supports `type: 'boolean' | 'numeric'` with a `targetValue`, and
`frequencyType: 'daily' | 'specific_days' | 'times_per_week'` where `frequencyValues` holds the
array or count. `timeOfDay` groups habits into morning/afternoon/evening/anytime.
`HabitLog` is unique per `(habitId, date)` with `date` stored as a `YYYY-MM-DD` string.

**Backend — `/api/lifestyle/analytics`**

| Route | Returns |
| --- | --- |
| `GET /heatmap?year=` | Per-day completion counts for a calendar year |
| `GET /trends` | Completions grouped by habit and date, last 30 days |
| `GET /summary` | Weekly summary |
| `GET /streaks` | Current streaks per habit |

**Frontend** — `/lifestyle/habit-tracker/dashboard` and `/analytics`

- Zustand store (`lib/store/habits-store.ts`) plus `lib/utils/habit-utils.ts` for local-date handling.
- `date-selector.tsx` — scrub through days; `habit-list` / `habit-item` — tap to log, numeric input
  for numeric habits; `habit-form` — create/edit; `habit-details` — per-habit history.
- `notification-settings.tsx` — reminder time + push subscription.
- Analytics page: `heatmap-chart`, `trends-chart`, `summary-cards` (Recharts).

### 5.2 Watchlist (Movies & TV)

**Backend — `/api/lifestyle/watchlist`** (`WatchlistService`, ~818 lines; TMDB-backed)

Discovery
- `GET /trending`, `GET /search?query=&page=` — proxied to TMDB with `TMDB_API_TOKEN`; poster and
  backdrop paths are rewritten to full `image.tmdb.org` URLs.

Lists
- `GET /lists`, `POST /lists`, `PATCH /lists/:id` (rename), `DELETE /lists/:id`
- `PATCH /lists/:id/status` — set every item in a list to one status
- `GET /mine` — the default list (auto-created on first use), `GET /keys` — lightweight membership
  keys for fast client-side "is this saved?" checks

Items
- `POST /` — add, `POST /import` — bulk import by title (TMDB search, first hit, 250 ms delay
  between calls for rate limits; reports `imported` / `failed` / `alreadyExists`)
- `PUT /:tmdbId/:mediaType/lists` — set which lists an item belongs to
- `PATCH /:tmdbId/:mediaType/status`, `DELETE /:tmdbId/:mediaType`
- `PATCH /items/status`, `POST /items/remove` — bulk operations
- Query params on `GET /`: `page`, `limit`, `sortBy` (`createdAt | voteAverage | popularity`),
  `order`, `genres` (comma-separated TMDB ids), `mediaType`, `status`. Status counts are returned
  independently of the status filter.

Sharing
- `POST /:id/share` creates a `WatchlistInvitation`, `GET /shared` lists lists shared with you.
- `/api/lifestyle/invitations` — `GET /` pending, `POST /:id/accept`, `POST /:id/reject`.

Uniqueness is enforced by `@@unique([watchlistId, tmdbId, mediaType])`; duplicates raise
`ConflictException`.

**Frontend** — `/lifestyle/watchlist`

- Three modes: **Library**, **Discover** (trending + search), **Shared**.
- `virtualized-watchlist-grid.tsx` — `@tanstack/react-virtual` for large libraries;
  `useInfiniteQuery` for pagination.
- `list-rail.tsx` — switch between lists; `list-actions.tsx` — rename/delete/bulk-status.
- `selection-toolbar.tsx` — multi-select with bulk add-to-lists, status change, remove.
- `item-lists-sheet.tsx` — per-item list membership; `share-watchlist-sheet.tsx` — invite by
  username; `shared-watchlist-section.tsx`; `confirm-sheet.tsx` for destructive actions.
- `watchlist-keys.ts` + `use-watchlist-actions.ts` centralize query keys and optimistic mutations.
- Header `invitations-inbox.tsx` shows pending invitations with accept/reject.

---

## 6. Communications — Email

### Backend — `/api/communications/emails`

| Route | Purpose |
| --- | --- |
| `GET /` | Cached inbox, `?page=&pageSize=&urgency=` |
| `POST /sync` | Pull up to 50 `in:inbox` messages from Gmail into `EmailCache` |
| `POST /triage` | Run AI triage on untriaged cached mail |
| `POST /send` | Send (optionally as a thread reply) |
| `GET /thread/:threadId` | Full thread |
| `GET /:messageId` | Single message with decoded body |
| `PATCH /:messageId/read` | Mark read/unread (also modifies the Gmail `UNREAD` label) |
| `PATCH /:messageId/star` | Star/unstar (Gmail `STARRED` label) |
| `GET /cron/sync` | Bearer `CRON_SECRET` — sync every Google-linked user |

`GmailService` wraps `googleapis`: OAuth client construction from the stored account, automatic
refresh-token persistence, message list/get/send/modify, header parsing, `From` parsing, and a
recursive MIME body decoder that prefers `text/html`, falls back to `text/plain`, then the snippet.

`AiTriageService` sends batched `{messageId, subject, fromEmail, snippet}` to `gemini-2.5-flash` and
gets back `urgency` (`urgent | normal | low`), `aiCategory`
(`work | personal | newsletter | notification | promotional | other`), and a ≤15-word `aiReason`.
Without `GEMINI_API_KEY`, or on any parse/API failure, every message defaults to `normal` / `other`
rather than failing the request.

Emails are cached in `EmailCache`, indexed by `userId`, `(userId, threadId)`, and
`(userId, date DESC)`.

### Frontend — `/communications/emails`

`emails-view.tsx`: list/thread split view, urgency filter chips (`urgent` / `normal` / `low`),
urgency badges, read/unread and star toggles with optimistic updates, a **Sync** button, an
**AI Triage** button, thread expansion, and a compose modal (to / subject / body, reply-in-thread
aware).

---

## 7. AI Search (Agentic Assistant)

### Backend — `POST /api/search/ask`

`SearchService` (~602 lines) runs a real function-calling loop against `gemini-2.5-flash`:

**Tools exposed to the model**

| Tool | What it queries |
| --- | --- |
| `queryTasks` | Tasks — filter by `status` (`active`/`completed`/`all`), `priority`, keyword |
| `queryNotes` | Notes — keyword over title and tags |
| `queryEmails` | `EmailCache` — filter by AI `urgency` / `category` / keyword |
| `queryWatchlist` | Saved movies & TV, optional `mediaType` |
| `queryHabitsAndLogs` | Habits + logs over a date range (default: last 7 days) |
| `searchMoviesAndTv` | Live TMDB search for recommendations |

The loop keeps executing every requested `functionCall`, feeding `functionResponse` parts back,
until the model emits final text. Along the way it extracts typed **references**
(`task | email | note | movie | habit`) from tool results and de-duplicates them by `type:id`.
A `category` parameter (`all | tasks | emails | notes | lifestyle`) restricts which tools the model
may call. The system prompt injects today's date and requires the model to call functions before
answering. Missing `GEMINI_API_KEY` returns a graceful "AI search is not configured" message.

### Frontend — global search dialog

`components/layout/search-dialog.tsx` lives in the app header on every protected page:
category filter chips, a streaming-feel loading state, a markdown answer, and **rich reference
cards** rendered per type — tasks show priority/due/labels and can be acted on inline, emails show
sender and urgency, notes show tags, movies show posters and TMDB ratings (and can be added to the
watchlist directly), habits show recent log status.

---

## 8. Notifications, Reminders & Digests

### Backend — `/api/communications/notifications`

| Route | Purpose |
| --- | --- |
| `GET /vapid-public-key` | Public key for the browser subscription |
| `POST /subscribe` | Store a `PushSubscription` + reminder time |
| `DELETE /unsubscribe` | Remove by endpoint |
| `GET /cron/reminders` | Bearer `CRON_SECRET` |
| `GET /cron/briefing` | Bearer `CRON_SECRET` |
| `GET /cron/digest` | Bearer `CRON_SECRET` |

- **Web Push** via `web-push` with VAPID (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`).
  A `410`/`404` from the push service prunes the dead subscription from the DB.
- Reminder times are normalized to `HH:00` on subscribe so the hourly cron matches exactly.

**Scheduled jobs** (`@nestjs/schedule`, `CronService`)

| Schedule | Job |
| --- | --- |
| Every hour | Habit reminders — for settings matching the current `HH:00`, push a nudge listing incomplete habits |
| `0 7 * * *` | Daily briefing push (title = greeting, body = the AI summary) |
| `0 20 * * 0` | Weekly digest email |

The `/cron/*` HTTP endpoints exist so the same jobs can be driven externally (e.g. Vercel Cron sets
`Authorization: Bearer <CRON_SECRET>`), guarded by an exact bearer comparison that fails closed when
`CRON_SECRET` is unset.

**Weekly digest** (`DigestService`, Resend): last-7-days habit hit/miss table, completed vs. overdue
task counts, and notes created — rendered as a dark-themed HTML email sent every Sunday.

### Frontend

`public/sw.js` is a service worker handling `push` (shows the notification with vibration) and
`notificationclick` (focuses the app). Subscription is managed from
`components/lifestyle/habit-tracker/notification-settings.tsx`.

---

## 9. Theming & UI System

### Frontend

- **Light / dark / system** via `next-themes` (`attribute="class"`).
- **12 color presets** — Liquid Glass (default), Midnight Aurora, Sunset Glow, Ocean Depths,
  Rose Garden, Forest Mist, Neon Nights, Golden Hour, Nordic Frost, Crimson Ember, Graphite Mono,
  Sandstone Dune. Each defines separate light and dark swatches (primary, secondary, and a
  three-stop gradient).
- `lib/theme-presets.ts` is deliberately framework-free so the **Server Component** root layout can
  inline `THEME_INIT_SCRIPT` in `<head>`, applying the stored `data-theme` **before first paint**
  (no flash). The values that actually style the app live in `packages/ui/src/styles/themes.css`.
- `lib/theme-store.tsx` — React context over the preset plus a `--refraction-intensity` CSS variable
  (clamped) driving `liquid-background.tsx`, the animated frosted-glass backdrop.
- `Settings → Appearance` previews each preset in the mode that will actually be applied.
- `scripts/check-theme-contrast.mjs` (`bun run check:themes`) validates contrast across presets.

### Shared UI — `packages/ui`

shadcn-style primitives: `avatar`, `button`, `card`, `chart`, `collapsible`, `dropdown-menu`,
`input`, `label`, `scroll-area`, `separator`, `sheet`, `sidebar`, `skeleton`, `tooltip`, plus
`use-mobile`, `cn`, and global/theme/TipTap stylesheets.

### App shell

`components/layout/index.tsx` — collapsible sidebar (`sidebar.tsx` + `nav-main.tsx` with nested
collapsible groups and active-route detection) and a sticky header carrying the search dialog,
mode toggle, invitations inbox, and user nav. Toasts come from `sonner`.

Navigation groups: **Dashboard** (Home) · **Lifestyle** (Watchlist, Habit Tracker → Daily Habits /
Analytics) · **Productivity** (Notes, Projects, Calendar, Todo, Focus) · **Communications**
(Emails) · **Settings** (Profile, Appearance).

---

## 10. Data Layer & Caching

### Backend

`PrismaService` extends `PrismaClient` over the `@prisma/adapter-pg` driver adapter; the generated
client is emitted to `apps/api/src/generated/prisma`. Schema: `apps/api/prisma/schema.prisma`
(368 lines, migrations in `apps/api/prisma/migrations`).

**Models** — `User`, `Session`, `Account`, `Verification` (Better Auth) · `Watchlist`,
`WatchlistItem`, `WatchlistInvitation` · `Note`, `NoteLink` · `EmailCache` · `Project`, `Column`,
`Task` · `Habit`, `HabitLog`, `NotificationSettings`, `PushSubscription` · `CalendarEvent` ·
`FocusSession`.

Every user-owned model cascades on user delete and carries `userId` indexes; hot paths get compound
indexes (`(userId, date DESC)` on emails, `(userId, myDayDate)` on tasks, `(userId, startTime)` on
calendar events, `(userId, startedAt)` on focus sessions).

### Frontend

- A **singleton QueryClient** in `packages/api-client/src/query-client` — `staleTime` 1 min,
  `gcTime` 24 h, 3 retries.
- **IndexedDB persistence** via `idb-keyval` + `PersistQueryClientProvider`, so the app renders from
  cache on reload and works offline-ish. Entries older than 24 h are evicted; a `buster` string
  invalidates all persisted caches on deploy.
- `@repo/api-client` exposes one typed module per domain — `calendar`, `dashboard`, `email`,
  `focus`, `habits` (+ `analytics`), `invitations`, `notes`, `search`, `tasks`, `watchlist` — all
  sharing `apiFetch`, so request/response types are identical on both sides of the wire.

---

## 11. Configuration

| Variable | Used by |
| --- | --- |
| `DATABASE_URL` | Prisma / Better Auth |
| `BETTER_AUTH_SECRET`, `WEB_URL`, `HTTPS_ENABLED` | Auth |
| `GOOGLE_CLIENT_ID` / `_SECRET` | Google login, Gmail, Calendar |
| `GITHUB_CLIENT_ID` / `_SECRET` | GitHub login |
| `GEMINI_API_KEY` | AI search, email triage, briefing |
| `TMDB_API_TOKEN` | Watchlist + movie search (`getOrThrow`) |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Weekly digest |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Web push |
| `CRON_SECRET` | `/cron/*` endpoint auth |
| `PORT` | API port (default 3000) |
| `NEXT_PUBLIC_API_BASE_URL` | Next.js `/api/*` rewrite target |
| `NEXT_PUBLIC_WEB_URL` | Better Auth client base URL |

Every AI/email/push integration degrades gracefully when its key is absent — the feature returns a
sensible default or logs a warning instead of erroring.

---

## 12. Developer Workflow

```sh
bun run bootstrap    # install + Postgres + database setup
bun run dev          # everything (turbo)
bun run dev:api      # API only  → :3000
bun run dev:web      # web only  → :8000
bun run build        # turbo build
bun run lint         # biome across the monorepo
bun run format       # biome format --write
bun run check-types  # tsc across the monorepo
bun run check:themes # theme contrast validation
bun run setup:db     # database bootstrap only
```

- **Docker Compose** runs Postgres 16 Alpine on `:5432`.
- **Husky** — `pre-commit` runs `biome check --write --linter-enabled=false --staged` (formatting
  only, re-staging exactly what was staged); `pre-push` is the build gate.
- **Jest** for API unit (`*.spec.ts`) and e2e tests.
- `.github/instructions/` holds NestJS and Next.js authoring conventions; `agents.md` documents the
  UI / API / Web / Documentation agent commands.
- Port convention: APIs in the `3xxx` range, frontends in `8xxx`.
