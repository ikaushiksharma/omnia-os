# Omnia OS — Feature Reference

A unified personal dashboard that pulls productivity (tasks, projects, notes, calendar, focus),
lifestyle (habits, watchlist), and communications (Gmail) into one workspace, with a Gemini-powered
assistant on top of it all.

This document describes every feature twice: **how the backend implements it** and **how the
frontend surfaces it**.

---

## 1. Architecture at a Glance

| Layer    | Tech                                                                                                                                 |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Monorepo | Turborepo + Bun workspaces (`apps/*`, `packages/*`)                                                                                  |
| Backend  | NestJS 11, Prisma 7 (PostgreSQL via `@prisma/adapter-pg`), Better Auth                                                               |
| Frontend | Next.js 16 (App Router), React 19, Tailwind CSS v4, TanStack Query v5, Lexical                                                       |
| Shared   | `@repo/api-client` (typed axios layer), `@repo/core` (domain logic), `@repo/ui` (shadcn-style components), `@repo/typescript-config` |
| AI       | Google Gemini (`gemini-3.8-flash`) for search, email triage, daily briefing, weekly habit insight                                    |
| External | Gmail API, Google Calendar API, TMDB, Resend (email), Web Push (VAPID)                                                               |
| Tooling  | Biome (lint + format), Husky (pre-commit format, pre-push build gate), Jest (API), Vitest (web, core), Docker Compose (Postgres 16)  |

```
apps/
  api/    NestJS REST API           → http://localhost:3000
  web/    Next.js app               → http://localhost:8000
packages/
  api-client/   typed API surface + shared QueryClient + IndexedDB persister
  core/         pure domain logic shared by API and web: day keys, habit schedule/streak
                engine, due dates, note text/wikilink/template helpers (built with tsup; vitest)
  ui/           shared component library, theme CSS, Lexical editor styles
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
  `{ success: false, statusCode, message, timestamp, path }`. Server errors are logged with their
  stack, client errors as a one-line warning.
- `apiFetch` in `packages/api-client/src/client.ts` unwraps the envelope, throws a typed `ApiError`,
  and redirects to `/auth/sign-in?callbackURL=…` on any `401`.

Global config: prefix `api` (auth routes excluded), `ValidationPipe` with
`whitelist: true, forbidNonWhitelisted: true`, CORS limited to `WEB_URL` + `localhost:8000`,
Nest's body parser disabled (required by Better Auth, which parses JSON up to 2 MB instead).

---

## 2. Authentication & Accounts

### Backend

- **Better Auth** mounted through `@thallesp/nestjs-better-auth` (`apps/api/src/auth/index.ts`).
- **Providers**
  - Email/username + password (`requireEmailVerification: false` — sign-up is
    social-only, so `disableSignUp` is set).
  - Google OAuth with `accessType: 'offline'` and extended scopes:
    `gmail.modify`, `gmail.send`, `calendar`, `calendar.events` — the same OAuth grant powers the
    Email and Calendar features.
  - GitHub OAuth.
- OAuth tokens are stored encrypted with `BETTER_AUTH_SECRET` (`encryptOAuthTokens`). Tokens saved
  before that stay readable; `apps/api/scripts/encrypt-oauth-tokens.ts` encrypts them, run once.
- **Username plugin** (3–30 chars). A `databaseHooks.user.create.after` hook auto-derives a username
  from the display name (NFD-normalized, stripped to `[a-z0-9]`, max 12 chars) plus a random suffix,
  retrying up to 5 times on unique-constraint collisions.
- **Password hashing** — Scrypt via `oslo/password`, exported as `hashPassword` / `verifyPassword`
  so `UserService` and Better Auth share one algorithm.
- **Secure cookies** enabled only when `NODE_ENV=production && HTTPS_ENABLED=true`.
- **User endpoints** (`/api/user`)
  - `GET /me`, `PATCH /profile` — read the profile; change the name or time zone.
  - `GET /has-password` — whether a credential account exists.
  - `PATCH /password` — set or change a password (current password required when one exists).

### Frontend

- `lib/auth-client.ts` — Better Auth React client with the username plugin; exports
  `signIn`, `signUp`, `signOut`, `useSession`.
- `proxy.ts` sends visitors without a session cookie to sign-in. It only looks for the cookie; the API
  checks the session itself.
- Route groups:
  - `(auth)` — `/auth/sign-in`, `/auth/sign-up`, `/auth/forgot-password`, `/auth/verify-email`.
  - `(protected)` — everything behind the app shell.
  - `(legal)` — `/privacy-policy`, `/terms-of-service`.
- Sign-in accepts **username + password** or **Google / GitHub** social buttons; a failed credential
  login explains that social-only accounts must set a password in Settings → Security.
- Sign-up is **social-only** (`signIn.social`).
- `Settings → Security` sets/updates a password so a social account gains username login.
- Omnia sends no reset emails: `/auth/forgot-password` explains how to sign in with Google or GitHub and
  set a new password.
- The account menu in the header has **Sign out**, which also clears the cached data and focus timer.

---

## 3. Dashboard & Daily Briefing

### Backend — `/api/dashboard`

| Endpoint        | Purpose                                                |
| --------------- | ------------------------------------------------------ |
| `GET /`         | Full dashboard payload; `?days=` (default 30, clamped) |
| `GET /activity` | Just the time series + trends for a different range    |
| `GET /briefing` | AI daily briefing                                      |

`DashboardService` builds one aggregated payload from day buckets:

- **Day buckets** — per-day counts of `tasksCompleted`, `tasksCreated`, `focusMinutes`,
  `habitsCompleted`, `notesTouched`.
- **Events** — today's calendar events. Tasks are not in the payload: the web app reads them from
  `/productivity/todo/open`.
- **Habits today**, with per-habit streak computation.
- **Focus** — minutes today and this week, sessions completed today, and the last 7 days.
- **Notes** — the total and the 5 most recently edited.
- **Emails** — unread and urgent counts, and 4 recent unread messages with urgent ones first.
- **Projects** — progress per board.
- **Watchlist** — library snapshot.
- **Derived** — trends (current vs. previous period with `deltaPercent`), a 26-week contribution heatmap
  (with per-metric breakdown and a 0–4 `level`), and an activity streak.

`BriefingService` gathers up to 5 urgent/due/My-Day tasks, 5 habits not yet completed today, and
3 unread urgent emails, then asks Gemini for a 1–2 sentence motivating summary. Without
`GEMINI_API_KEY` it falls back to a deterministic sentence ("2 tasks to look at first…"). The
greeting is time-of-day aware.

### Frontend — `/`

`components/dashboard/dashboard-view.tsx` composes:

- `briefing` — the AI briefing text; the greeting in the page header is worked out in the browser
- `today-card` — add, tick off and plan today's tasks and events; `tasks-card`, `habits-card`, `focus-card`
- `trends` (loaded after the rest of the page) — `metric-tiles` with trend deltas and `trend-chart`;
  the default range comes from the single dashboard payload, other ranges lazily fetch
  `/dashboard/activity`
- `activity-heatmap` — GitHub-style contribution grid
- `projects-card`, `notes-card`, `library-card`
- `customize-sheet` — show, hide and reorder cards (kept in the browser)

---

## 4. Productivity

### 4.1 Projects & Kanban

**Backend — `/api/productivity/projects`** (`ProjectsService`)

| Method               | Route                                                         |
| -------------------- | ------------------------------------------------------------- |
| GET / POST           | `/` — list, create (creates default columns)                  |
| GET / PATCH / DELETE | `/:projectId`                                                 |
| POST                 | `/:projectId/columns`, `/:projectId/columns/reorder`          |
| PATCH / DELETE       | `/:projectId/columns/:columnId`                               |
| POST                 | `/:projectId/tasks`                                           |
| PATCH                | `/:projectId/tasks/:taskId`, `/:projectId/tasks/:taskId/move` |
| DELETE               | `/:projectId/tasks/:taskId`                                   |

Data model: `Project → Column → Task`, each with `position` for ordering; a column can be flagged
`isCompleted` (moving a task there completes it). Tasks carry `priority`, `dueDate`, `dueTime`,
`labels[]`, `subtasks`, `description`, `notes`, `isUrgent`, `isImportant`, `myDayDate`,
`completedAt`, and recurrence fields. Ownership is enforced by `assertProjectOwner` /
`assertColumnOwner` / `ownedTask`.

**Recurring tasks** — `recurrenceRule` (JSON) is interpreted by
`common/utils/recurrence.ts::calculateNextOccurrence`, supporting `daily | weekly | monthly` with an
`interval`, `daysOfWeek[]`, and `dayOfMonth` (clamped to the month's last day). Completing a
recurring task opens the next instance in the column it was in, linked to the first task of the
series via `recurrenceParentId`. A series has at most one open task.

**Calendar push** — a task with a due date is mirrored into Google Calendar as a `[Task] …` all-day
event through `CalendarService.pushTaskToCalendar` (upsert by `taskId`, failures logged not thrown).

**Frontend** — `/productivity/projects` and `/productivity/projects/[projectId]`

- `kanban-board.tsx` — full drag-and-drop board via `@dnd-kit` with both
  `horizontalListSortingStrategy` (columns) and `verticalListSortingStrategy` (cards),
  inline add-task, a column menu (name, colour, completed flag, delete), and optimistic reordering.
- `task-list-view.tsx` — the same tasks as a sortable list, switched with `?view=list`.
- Tasks open in the shared `todo/task-sheet.tsx` (see 4.2).

### 4.2 Todo — My Day, Upcoming, All, Matrix

**Backend — `/api/productivity/todo`**

| Route                | Purpose                                                     |
| -------------------- | ----------------------------------------------------------- |
| `GET /open`          | Every open task; the web app builds all its views from this |
| `GET /completed`     | Completed in the last 7 days (newest 50)                    |
| `POST /tasks`        | Quick-add                                                   |
| `POST /my-day/order` | Save the order of My Day                                    |

Quick-add tasks land in a **hidden Inbox project** created on demand by `getOrCreateInbox`, so a
user can capture a task without picking a board.

**Frontend** — `/productivity/todo`

- Tabs: **My Day**, **Upcoming**, **All** and **Matrix**. One list of open tasks feeds all of them
  (`use-tasks.ts`), so a change shows everywhere at once and rolls back if the save fails.
- `quick-add-bar.tsx` — one line such as "Pay rent tomorrow 6pm high" (`parse-quick-add.ts`).
- `my-day-view.tsx` — today's list, reorder by drag, plan more tasks, move left-over tasks to today.
- `all-tasks-view.tsx` — Upcoming (grouped by due date) and All, with search, project and priority
  filters.
- `eisenhower-matrix.tsx` — four-quadrant urgent/important grid.
- `task-row.tsx`, `task-sheet.tsx` — row actions, multi-select, project, status, priority, labels,
  description, notes, subtasks, due time, recurrence.

### 4.3 Notes

**Backend — `/api/productivity/notes`**

| Route                                                                           | Purpose                                                                                                                                                                            |
| ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /`                                                                         | Summaries only (never `content`), keyset-paginated: `?status=active\|archived\|trashed&folderId=&tag=&pinned=&daily=&sort=&order=&cursor=&limit=`; pinned first in the active list |
| `POST /`                                                                        | Create (`title?`, `content?`, `tags?`, `folderId?`, `templateKey?`) — defaults to a valid empty doc                                                                                |
| `GET /:id`, `PATCH /:id`                                                        | Read / update. `PATCH` needs `version` when title, content or tags change and returns **409** if the note moved on; pin/folder changes don't                                       |
| `DELETE /:id`, `POST /:id/restore`, `DELETE /:id/purge`, `POST /trash/empty`    | Trash (30-day retention, purged by the hourly cron)                                                                                                                                |
| `POST /:id/archive`, `/unarchive`, `/duplicate`, `POST /bulk`                   | Lifecycle and bulk actions                                                                                                                                                         |
| `GET /search?q=`                                                                | Ranked full-text search (prefix matching, highlighted snippets)                                                                                                                    |
| `GET /daily?date=&today=`                                                       | Get-or-create the daily note                                                                                                                                                       |
| `GET /counts`, `/tags`, `PATCH /tags`, `/graph`, `/refs?ids=`, `/:id/backlinks` | Sidebar counts, tag list/rename/merge, graph, wikilink titles, backlinks                                                                                                           |
| `GET /:id/versions`, `/:id/versions/:v`, `PUT /:id/versions/:v/restore`         | Version history                                                                                                                                                                    |
| `GET /export`, `POST /import`                                                   | JSON backup                                                                                                                                                                        |
| `/folders` (+ `/:folderId`, `/reorder`)                                         | Nested folders                                                                                                                                                                     |

Model: `Note` (`@@map("note")`, user FK, `version`, `content` as ProseMirror JSON,
`plainText`/`excerpt`/`wordCount` derived on write, `isPinned`, `archivedAt`, `deletedAt`,
`dailyDate`, a generated `tsvector` column with a GIN index), `NoteFolder`, `NoteVersion`
(a snapshot when an editing session starts, at most every 10 minutes, or the title changes; newest 50 kept) and
`NoteLink`. Links are **derived server-side** from wikilink nodes in the same transaction as the
content write, so they can't disagree with the text.

**Frontend** — `/productivity/notes`, `/productivity/notes/[noteId]`, `/productivity/notes/graph`

- Three panes: sidebar (Today's note, All / Pinned / Daily, folder tree, tags, Archive, Trash,
  import/export), a virtualised list with full-text search and sort, and the editor. The list context
  lives in the URL. Phones show one pane at a time.
- **Autosave** (`hooks/use-note-autosave.ts`): one pipeline for title, tags and body; dirty fields
  only; an IndexedDB draft that is deleted only after the server acknowledges; flush on hide / unload
  (keepalive) / unmount; stale-draft recovery; a conflict banner on 409 ("Load theirs" / "Keep mine").
- **Editor** (`editor/`): Lexical, with converters in `editor/doc/` to and from the stored
  ProseMirror JSON (see [docs/lexical-migration.md](docs/lexical-migration.md)). It has a slim
  toolbar, a selection bubble menu, `/` slash commands, `[[` wikilinks with title search and "create
  note", `:` emoji, tables, task lists, highlighted code, **calc blocks** (sandboxed mathjs; results
  are shown with CSS, never written into the document), find & replace (all matches, case, replace
  all), Markdown copy/download/import, version history. Wikilinks store the target id and show its
  current title.
- `note-graph.tsx` — d3-force layout ticked over animation frames, pan/zoom, neighbour highlighting.

### 4.4 Calendar

**Backend — `/api/productivity/calendar`**

- `POST /sync` — pulls the next **14 days** from the user's `primary` Google Calendar
  (`singleEvents: true`, ordered by start) and upserts each into `CalendarEvent` keyed by
  user and `googleEventId`, as everyone invited to a meeting shares its id. All-day events are detected by the absence of `start.dateTime`.
- `GET /events` — cached events from yesterday to 14 days ahead, without the ones pushed from tasks.
- The Google client comes from `googleClientFor` (`src/auth/google-client.ts`), shared with Gmail. Better
  Auth hands it a valid access token, refreshing an expired one first.

**Frontend** — `/productivity/calendar`: a month grid of synced Google events and open tasks with a due
date. Picking a day lists it in a side panel (a sheet on phones), dragging a task changes its due date,
and there is a project filter and a manual **Sync Google** button.

### 4.5 Focus (Pomodoro)

**Backend — `/api/productivity/focus`**

| Route            | Purpose                                                                          |
| ---------------- | -------------------------------------------------------------------------------- |
| `POST /sessions` | Save a finished session (its id makes a retry safe), optionally for a task/habit |
| `GET /`          | Overview: today, the week, and time per task                                     |

**Frontend** — `/productivity/focus`. The timer runs in the browser (`focus-provider.tsx`), so it
survives page changes and reloads. Choose **Custom** for a 1–180 minute session without changing
the default. Full screen blurs the workspace behind the timer. The timer supports keyboard shortcuts,
a daily goal, sound, notifications and a long break after four rounds.
Focus on a habit measured in minutes or hours adds the time to that habit. Finished sessions and
early stops of at least a minute stay in this browser until the server acknowledges them. Pending
saves retry when the account opens the workspace or the browser reconnects.

---

## 5. Lifestyle

### 5.1 Habit Tracker

**Engine — `packages/core/src/habits`.** One pure implementation of scheduling, outcomes, streaks,
completion rates and weekly progress, used by the API (habits, analytics, dashboard, briefing,
digest, reminders, AI search) and the web app, so every surface shows the same numbers. It works on
`YYYY-MM-DD` day keys only (UTC arithmetic on date-only values — DST can't skip or repeat a day).
Rules: `skipped` pauses a streak, `missed` / a past unlogged scheduled day breaks it, an unlogged
today is `pending`; `times_per_week` habits streak in weeks and their target shrinks for skipped days.
A paused day (`pause.ts`) counts as not scheduled, so a break never costs a streak. Streak goals are in
`milestone.ts`.

**Backend — `/api/lifestyle/habits`**

| Route                                               | Purpose                                                                                                    |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `GET /`, `POST /`, `GET/PATCH/DELETE /:id`          | Habits (no logs embedded). Validated DTOs; `PATCH` can't touch ownership or bookkeeping fields             |
| `PATCH /reorder`, `POST /:id/archive`, `/unarchive` | Ordering and archiving (history kept)                                                                      |
| `PATCH /pause`, `PATCH /resume`                     | Start or end a break for one or many habits                                                                |
| `GET /day?date=&today=`                             | The Today feed: habits listed that day with log, outcome, current streak and weekly progress               |
| `GET /logs?from=&to=`                               | Logs for a range (≤ 400 days)                                                                              |
| `PUT /:id/logs/:date`, `DELETE /:id/logs/:date`     | Log / unlog. Numeric status is derived (`partial` below target, `completed` at it); returns the new streak |
| `GET /:id/stats`                                    | Stats, month calendar outcomes, weekday breakdown, journal                                                 |
| `GET/PUT /reminders`                                | Daily check-in and per-habit reminder times                                                                |

`/api/lifestyle/analytics/overview` returns completion rate vs the previous period, per-habit rates
and streaks, a daily trend, a 365-day heatmap with relative intensity, and weekday / time-of-day
breakdowns; `/insight` returns a cached Gemini reflection on last week (deterministic fallback).

Models: `Habit` (enums, icon, colour, unit, step, start date, position, `category`,
`pauses`, `archivedAt`), `HabitLog`
(`date` stays a string with a format CHECK; status `completed | partial | skipped | missed`),
`NotificationSettings` (unique per user/habit, `lastSentOn`), `HabitInsight`.

**Time zones.** The browser's zone is stored in `User.timezone` (`components/providers/timezone-sync.tsx`);
the client sends its date as `today`, which the server trusts within ±1 day (`common/clock`).

**Frontend** — `/lifestyle/habit-tracker` (Today · Week · Insights tabs) and `/lifestyle/habit-tracker/[habitId]`

- Today: a week strip with per-day completion rings, grouped habits, 44 px check / numeric stepper,
  per-habit menu (focus, skip, missed, note, clear, edit, pause, archive). Filter by category, hide
  done habits; a side panel shows breaks, the week and streaks with their next goal.
- Week: habits × days grid, tap to backfill, arrow-key navigation.
- Insights: tiles, AI weekly reflection, trend, per-habit rates, weekday and time-of-day bars, heatmap.
- Create/edit sheet with starter presets, schedule, reminder; Manage sheet for drag reordering and
  archived habits; detail page with a navigable month calendar, amounts per day and journal.
- Optimistic writes (`use-habit-actions.ts`) patch every cached view, run in order per habit and roll
  back precisely on failure.

### 5.2 Watchlist (Movies & TV)

**Backend — `/api/lifestyle/watchlist`** (`WatchlistService`, TMDB-backed)

Discovery

- `GET /trending`, `GET /search?query=&page=` — proxied to TMDB with `TMDB_API_TOKEN`; poster and
  backdrop paths are rewritten to full `image.tmdb.org` URLs.
- `GET /details/:mediaType/:id` — genres, runtime, certification, trailer, cast, seasons, collection.
- `GET /details/tv/:id/season/:season`, `GET /collections/:id` — episodes of a season, films of a
  collection.

Lists

- `GET /lists`, `POST /lists`, `PATCH /lists/:id` (rename), `DELETE /lists/:id`
- `PATCH /lists/:id/status` — set every item in a list to one status
- `GET /:id` — one list and its items, for its owner or anyone who accepted an invitation to it
- `GET /mine` — the default list (auto-created on first use), `GET /keys` — lightweight membership
  keys for fast client-side "is this saved?" checks

Items

- `POST /` — add, `POST /import` — bulk import by title (TMDB search, first hit, 250 ms delay
  between calls for rate limits; reports `imported` / `failed` / `alreadyExists`)
- `PUT /:tmdbId/:mediaType/lists` — set which lists an item belongs to
- `PATCH /:tmdbId/:mediaType/status`, `DELETE /:tmdbId/:mediaType`
- `PATCH /items/status`, `POST /items/remove` — bulk operations
- Query params on `GET /` and `GET /:id`: `page`, `limit`, `query` (title), `sortBy` (`createdAt |
  voteAverage | popularity`), `order`, `genres` (comma-separated TMDB ids), `mediaType`, `status`.
  Status counts are returned independently of the status filter.

Sharing

- `POST /:id/share` invites a user by email (`WatchlistInvitation`), `GET /shared` lists lists shared with you.
- `/api/lifestyle/invitations` — `GET /` pending, `POST /:id/accept`, `POST /:id/reject`.

Uniqueness is enforced by `@@unique([watchlistId, tmdbId, mediaType])`; duplicates raise
`ConflictException`.

**Frontend** — `/lifestyle/watchlist`

- Three sections: **My lists**, **Discover** (trending + search), **Shared with me**.
- `virtualized-watchlist-grid.tsx` — `@tanstack/react-virtual` for large libraries;
  `useInfiniteQuery` for pagination.
- `list-rail.tsx` — switch between lists; `list-actions.tsx` — rename/delete/bulk-status.
- `selection-toolbar.tsx` — multi-select with bulk add-to-lists, status change, remove.
- `item-lists-sheet.tsx` — per-item list membership; `share-watchlist-sheet.tsx` — invite by
  email; `shared-watchlist-section.tsx`; `confirm-sheet.tsx` for destructive actions.
- `media-info-dialog.tsx` — details, trailer link, cast, episodes and collection;
  `video-player-dialog.tsx` plays a title in an embedded `vidy.st` player.
- `watchlist-keys.ts` + `use-watchlist-actions.ts` centralize query keys and optimistic mutations.
- Header `invitations-inbox.tsx` shows pending invitations with accept/reject.

---

## 6. Communications — Email

### Backend — `/api/communications/emails`

| Route                    | Purpose                                                         |
| ------------------------ | --------------------------------------------------------------- |
| `GET /`                  | Cached inbox, `?page=&pageSize=&urgency=`                       |
| `POST /sync`             | Pull up to 50 `in:inbox` messages from Gmail into `EmailCache`  |
| `POST /triage`           | Run AI triage on untriaged cached mail                          |
| `POST /send`             | Send (optionally as a thread reply)                             |
| `GET /thread/:threadId`  | Full thread                                                     |
| `GET /:messageId`        | Single message with decoded body                                |
| `PATCH /:messageId/read` | Mark read/unread (also modifies the Gmail `UNREAD` label)       |
| `PATCH /:messageId/star` | Star/unstar (Gmail `STARRED` label)                             |
| `GET /cron/sync`         | Bearer `CRON_SECRET` — sync and triage every Google-linked user |

`GmailService` wraps `googleapis`: an OAuth client from `googleClientFor`, message list/get/send/modify, header parsing, `From` parsing, and a
recursive MIME body decoder that prefers `text/html`, falls back to `text/plain`, then the snippet.

`AiTriageService` sends batched `{messageId, subject, fromEmail, snippet}` to `gemini-3.8-flash` and
gets back `urgency` (`urgent | normal | low`), `aiCategory`
(`work | personal | newsletter | notification | promotional | other`), and a ≤15-word `aiReason`.
Without `GEMINI_API_KEY`, or on any parse/API failure, every message defaults to `normal` / `other`
rather than failing the request.

Emails are cached in `EmailCache`, indexed by `userId`, `(userId, threadId)`, and
`(userId, date DESC)`.

### Frontend — `/communications/emails`

`emails-view.tsx`: list/thread split view with the open thread in the URL, urgency filter chips
(`urgent` / `normal` / `low`), urgency badges, an optimistic star toggle, a **Sync** button and a
**Triage** button. Opening an unread email marks it read. `email-thread.tsx` shows each message in a
sandboxed frame, and `email-compose-dialog.tsx` writes new mail and replies in the thread.

---

## 7. AI Search (Agentic Assistant)

### Backend — `POST /api/search/ask`

`SearchService` runs a real function-calling loop against `gemini-3.8-flash`:

**Tools exposed to the model**

| Tool                 | What it queries                                                              |
| -------------------- | ---------------------------------------------------------------------------- |
| `queryTasks`         | Tasks — filter by `status` (`active`/`completed`/`all`), `priority`, keyword |
| `queryNotes`         | Notes — keyword over title and tags                                          |
| `queryEmails`        | `EmailCache` — filter by AI `urgency` / `category` / keyword                 |
| `queryWatchlist`     | Saved movies & TV, optional `mediaType`                                      |
| `queryHabitsAndLogs` | Habits with streak, completion rate and logs (default: last 7 days)          |
| `searchMoviesAndTv`  | Live TMDB search for recommendations                                         |

The loop keeps executing every requested `functionCall`, feeding `functionResponse` parts back,
until the model emits final text. Along the way it extracts typed **references**
(`task | email | note | movie | habit`) from tool results and de-duplicates them by `type:id`.
A `category` parameter (`all | tasks | emails | notes | lifestyle`) restricts which tools the model
may call. The system prompt injects today's date and requires the model to call functions before
answering. Missing `GEMINI_API_KEY` returns a graceful "AI search is not configured" message.

### Frontend — global search dialog

`components/layout/search-dialog.tsx` lives in the app header on every protected page:
⌘K / Ctrl K to open, category filter chips, a loading state, a markdown answer, and **rich reference
cards** rendered per type — tasks show priority/due/labels and can be acted on inline, emails show
sender and urgency, notes show tags, movies show posters and TMDB ratings (and can be added to the
watchlist directly), habits show recent log status. Before a question is asked it offers actions
(`search-actions.tsx`): add what was typed as a task, start or pause focus, create a habit.

---

## 8. Notifications, Reminders & Digests

### Backend — `/api/communications/notifications`

| Route                                                   | Purpose                                                                 |
| ------------------------------------------------------- | ----------------------------------------------------------------------- |
| `GET /vapid-public-key`                                 | Public key for the browser subscription                                 |
| `POST /subscribe`, `DELETE /unsubscribe`                | Store / remove a `PushSubscription` (endpoint is unique)                |
| `GET /subscription?endpoint=`                           | Whether the server still holds this browser's subscription              |
| `POST /test`                                            | Send a test notification                                                |
| `GET /cron/hourly`                                      | Bearer `CRON_SECRET` — reminders, briefing, digest and note-trash purge |
| `GET /cron/reminders`, `/cron/briefing`, `/cron/digest` | Bearer `CRON_SECRET` — individual jobs                                  |

- **Web Push** via `web-push` with VAPID. A `410`/`404` prunes the dead subscription.
- Everything is matched against each user's **local** hour (`User.timezone`): a 20:00 reminder fires
  at 20:00 where the user is. Reminders are sent only for habits the engine says still need doing
  today (scheduled, not done, not skipped, weekly target not met), at most once per local day
  (`lastSentOn`), with a **Mark done** action when a single habit is left.
- The hourly run can come late, so each message may still go out up to three hours after its time.
  The briefing and digest save their day too (`User.lastBriefingOn`, `lastDigestOn`), so a second run
  sends nothing. A reminder set for a time that has already passed starts the next day.
- Cron endpoints are `@AllowAnonymous()` (cron calls carry no session) and check the bearer secret,
  failing closed when `CRON_SECRET` is unset. `.github/workflows/hourly-jobs.yml` calls
  `/api/.../cron/hourly` every hour (repository secrets `API_URL` and `CRON_SECRET`), because Vercel's
  free plan runs `apps/api/vercel.json` only once a day.

**Scheduled jobs** (`CronService.handleHourly`): habit reminders; the daily briefing at the user's
07:00; the weekly digest on Sunday at the user's 20:00; purging notes in the trash for 30 days.

**Weekly digest** (`DigestService`, Resend): per-habit completed vs. scheduled for the last seven
days (skips excluded), completed vs. overdue tasks, and notes created.

### Frontend

`public/sw.js` shows notifications (with actions), handles **Mark done** by logging the habit
directly, opens the relevant page otherwise, and re-subscribes on `pushsubscriptionchange`.
Reminder settings live in the Habits page (bell icon): this device's subscription, the daily
check-in time, and per-habit reminders.

---

## 9. Theming & UI System

### Frontend

- **Light / dark / system** via `next-themes` (`attribute="class"`).
- **12 accent presets** — Cobalt (default, stored as `liquid-glass`), Midnight Aurora, Sunset Glow,
  Ocean Depths, Rose Garden, Forest Mist, Neon Nights, Golden Hour, Nordic Frost, Crimson Ember,
  Graphite Mono, Sandstone Dune. Each defines separate light and dark swatches (primary, secondary,
  and a three-stop gradient).
- `lib/theme-presets.ts` is deliberately framework-free so the **Server Component** root layout can
  inline `THEME_INIT_SCRIPT` in `<head>`, applying the stored theme settings **before first paint**
  (no flash). The values that actually style the app live in `packages/ui/src/styles/themes.css`.
- `lib/theme-store.tsx` — React context over the preset, the ambient backdrop, reduced motion and the
  frost strength (`--refraction-intensity`, clamped), saved in `localStorage` and synced across tabs.
- **Solid surfaces by default.** The optional ambient backdrop (`theme-backdrop.tsx`) puts a still,
  theme-coloured picture behind frosted panels; its code loads only when it is on.
- `Settings → Appearance` sets all of these, plus the colour mode, and previews each preset in the mode
  that will actually be applied. See [docs/design-system.md](docs/design-system.md) for the design rules.
- `scripts/check-theme-contrast.mjs` (`bun run check:themes`) validates contrast across presets and that
  the preview swatches match the CSS.

### Shared UI — `packages/ui`

shadcn-style primitives: `alert-dialog`, `avatar`, `badge`, `button`, `card`, `chart`, `collapsible`,
`command`, `dialog`, `dropdown-menu`, `icon-swap`, `input`, `label`, `page-header`, `popover`,
`progress`, `scroll-area`, `select`, `separator`, `sheet`, `sidebar`, `skeleton`, `state` (empty, error
and loading), `switch`, `tabs`, `textarea`, `toggle`, `toggle-group`, `tooltip`, plus `use-mobile`, `cn`,
and global/theme/Lexical stylesheets.

### App shell

`components/layout/index.tsx` — collapsible sidebar (`sidebar.tsx` + `nav-main.tsx` with labelled
groups and active-route detection) beside one content panel, whose header stays put while its body
scrolls. The header carries the search dialog, the running focus timer, the invitations inbox and the
account menu (settings, colour mode, sign out). Toasts come from `sonner`.

Navigation groups: **Overview** (Home) · **Plan** (Tasks, Projects, Calendar, Focus) · **Capture**
(Notes, Email) · **Life** (Habits, Watchlist), with **Settings** (Profile, Security, Appearance) in the
footer.

---

## 10. Data Layer & Caching

### Backend

`PrismaService` extends `PrismaClient` over the `@prisma/adapter-pg` driver adapter; the generated
client is emitted to `apps/api/src/generated/prisma`. Schema: `apps/api/prisma/schema.prisma`
(migrations in `apps/api/prisma/migrations`).

**Models** — `User`, `Session`, `Account`, `Verification` (Better Auth) · `Watchlist`,
`WatchlistItem`, `WatchlistInvitation` · `Note`, `NoteFolder`, `NoteVersion`, `NoteLink` ·
`EmailCache` · `Project`, `Column`,
`Task` · `Habit`, `HabitLog`, `HabitInsight`, `NotificationSettings`,
`PushSubscription` · `CalendarEvent` ·
`FocusSession`.

Every user-owned model cascades on user delete and carries `userId` indexes; hot paths get compound
indexes (`(userId, date DESC)` on emails, `(userId, myDayDate)` on tasks, `(userId, startTime)` on
calendar events, `(userId, startedAt)` on focus sessions).

### Frontend

- A **singleton QueryClient** in `packages/api-client/src/query-client` — `staleTime` 1 min,
  `gcTime` 24 h, 3 retries.
- **IndexedDB persistence** via `idb-keyval` + `PersistQueryClientProvider`, so the app renders from
  cache on reload and works offline-ish. Entries older than 24 h are evicted; a `buster` string
  drops all persisted caches when it is changed, which is done when cached data changes shape.
- `@repo/api-client` exposes one typed module per domain — `calendar`, `dashboard`, `email`,
  `focus`, `habits` (+ analytics and notifications), `invitations`, `notes`, `search`, `tasks`, `user`,
  `watchlist` — all sharing `apiFetch`. Its types are written by hand to match the API; only
  `@repo/core` types are shared by both sides.

---

## 11. Configuration

| Variable                                                 | Used by                                 |
| -------------------------------------------------------- | --------------------------------------- |
| `DATABASE_URL`                                           | Prisma / Better Auth                    |
| `BETTER_AUTH_SECRET`, `WEB_URL`, `HTTPS_ENABLED`         | Auth                                    |
| `GOOGLE_CLIENT_ID` / `_SECRET`                           | Google login, Gmail, Calendar           |
| `GITHUB_CLIENT_ID` / `_SECRET`                           | GitHub login                            |
| `GEMINI_API_KEY`                                         | AI search, triage, briefing, insight    |
| `TMDB_API_TOKEN`                                         | Watchlist + movie search (`getOrThrow`) |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL`                    | Weekly digest                           |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Web push                                |
| `CRON_SECRET`                                            | `/cron/*` endpoint auth                 |
| `PORT`                                                   | API port (default 3000)                 |
| `NEXT_PUBLIC_API_BASE_URL`                               | Next.js `/api/*` rewrite target         |
| `NEXT_PUBLIC_WEB_URL`                                    | Better Auth client base URL             |

Every AI/email/push integration degrades gracefully when its key is absent — the feature returns a
sensible default or logs a warning instead of erroring.

---

## 12. Developer Workflow

```sh
bun run bootstrap    # bun install, then setup:db
bun run dev          # everything (turbo)
bun run dev:api      # API only  → :3000
bun run dev:web      # web only  → :8000
bun run build        # turbo build
bun run lint         # biome across the monorepo
bun run format       # biome format --write
bun run check-types  # tsc across the monorepo
bun run check:themes # theme contrast validation
bun run setup:db     # starter-template script: creates a database, writes .env, runs no migrations
bun run test         # Jest (API) and Vitest (web, core)
```

- **Docker Compose** runs Postgres 16 Alpine on `:5432`.
- **Husky** — `pre-commit` runs `biome check --write --linter-enabled=false --staged` (formatting
  only, re-staging exactly what was staged); `pre-push` is the build gate.
- **Jest** for API unit (`*.spec.ts`) and e2e tests; **Vitest** for `apps/web` and `packages/core`.
- [README.md](README.md) has the steps for a first run, including the migrations.
- `.github/instructions/` holds NestJS and Next.js authoring conventions; `agents.md` documents the
  UI / API / Web / Documentation agent commands.
- Port convention: APIs in the `3xxx` range, frontends in `8xxx`.
