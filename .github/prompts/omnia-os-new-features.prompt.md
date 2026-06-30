# Plan: 6 New Features — Omnia OS

**TL;DR:** Four phases ordered by complexity. Habit streaks ship first (no schema change needed), AI briefing + digest next (reuse Gemini + Resend + existing cron), Calendar sync + Pomodoro after (new schemas, reuse Gmail OAuth pattern), and Note Linking last (schema + TipTap extension + graph UI).

---

## Phase 1 — Habit Streaks & Analytics

_No schema change. Pure computation on existing `HabitLog` data._

1. Extend `analytics.service.ts` — add `getStreaks(userId)`: per habit, sort `HabitLog` dates and compute `currentStreak`, `longestStreak`, milestones (7/30/100 days)
2. Add `GET /lifestyle/analytics/streaks` in `analytics.controller.ts`
3. Add `analyticsApi.getStreaks()` in `packages/api-client/src/habits.ts`
4. Web — add Streak section to `habit-dashboard.tsx` using Recharts BarChart (already installed); streak badge per habit

**Files:** `analytics.service.ts`, `analytics.controller.ts`, `packages/api-client/src/habits.ts`, `components/lifestyle/habit-tracker/habit-dashboard.tsx`

---

## Phase 2A — AI Daily Briefing

_Reuse Gemini + existing cron/push notification pattern._

1. Create `apps/api/src/dashboard/briefing.service.ts` — fetch today's urgent tasks, incomplete habits, unread urgent emails via Prisma → send to Gemini → return `{ greeting, taskHighlights[], habitReminders[], emailAlerts[], summary }`
2. Add `GET /dashboard/briefing` in `dashboard.controller.ts`
3. Add 07:00 daily `@Cron` in `cron.service.ts` (existing file) — generate briefing, push via `NotificationsService.sendNotification()`. Add `GET /cron/briefing` HTTP fallback (matching CRON_SECRET pattern)
4. Add `dashboardApi.getBriefing()` in `packages/api-client/src/dashboard.ts`
5. Web — add "Today's Briefing" collapsible card on dashboard page with React Query `['briefing', today]`

**Files:** `dashboard/briefing.service.ts` (new), `dashboard.module.ts`, `cron.service.ts`, `packages/api-client/src/dashboard.ts`, `apps/web/app/(protected)/page.tsx`

---

## Phase 2B — Weekly Review Email Digest

_Reuse Resend (already in `package.json`) + cron pattern._

1. Create `apps/api/src/communications/email/digest.service.ts` — aggregate 7-day stats (habits hit/missed, tasks completed vs overdue, notes created) → render HTML email template → send via Resend to `user.email`
2. Add `@Cron` Sunday 20:00 in `cron.service.ts`. Add `GET /cron/digest` HTTP fallback (CRON_SECRET-protected)
3. Register `DigestService` in `email.module.ts`

**Files:** `email/digest.service.ts` (new), `cron.service.ts`, `notifications.controller.ts`, `email.module.ts`

---

## Phase 3A — Google Calendar Sync

_Reuse exact `getAuth()` OAuth pattern from `gmail.service.ts`. `googleapis` already installed._

1. **Schema** — add `CalendarEvent` model: `id, userId, googleEventId (unique), title, description, startTime, endTime, allDay, color, isTask, taskId?`. Run migration.
2. Create `apps/api/src/productivity/calendar/calendar.service.ts` — copy `getAuth()` from `gmail.service.ts`; add `syncEvents(userId)` (fetch next 14 days), `createEvent`, `updateEvent`, `deleteEvent`, `pushTaskToCalendar(userId, task)`
3. Create `calendar.controller.ts`, `calendar.module.ts`, register in `app.module.ts`
4. Hook `pushTaskToCalendar()` into `projects.service.ts` on task create/update when `dueDate` is set
5. Add `packages/api-client/src/calendar.ts`
6. Web — update calendar page to show both task events (existing colors) and Google Calendar events (distinct color)

**Files:** `schema.prisma`, `productivity/calendar/` (new module), `projects.service.ts`, `packages/api-client/src/calendar.ts`, `apps/web/app/(protected)/productivity/calendar/page.tsx`

---

## Phase 3B — Focus / Pomodoro Timer _(parallel with 3A)_

1. **Schema** — add `FocusSession` model: `id, userId, taskId?, startedAt, endedAt?, durationSeconds?, sessionType (work|short_break|long_break)`. Run migration.
2. Create `apps/api/src/productivity/focus/` — `focus.service.ts` (start, end, getHistory, getDailyStats), `focus.controller.ts`, `focus.module.ts`
3. Add `packages/api-client/src/focus.ts`
4. Web — create `components/productivity/focus/pomodoro-timer.tsx`: countdown timer (25/5/15 min), task selector, start/pause/stop; calls API on start/end
5. Add "Focus" nav entry in `components/layout/sidebar.tsx` under Productivity

**Files:** `schema.prisma`, `productivity/focus/` (new), `packages/api-client/src/focus.ts`, `components/productivity/focus/pomodoro-timer.tsx` (new), `components/layout/sidebar.tsx`

---

## Phase 4 — Smart Note Linking / Knowledge Graph

_Most complex: schema + TipTap extension + graph visualization._

1. **Schema** — add `NoteLink` model: `id, sourceNoteId, targetNoteId, createdAt`. Unique on `[sourceNoteId, targetNoteId]`. Run migration.
2. Backend — add `syncLinks(noteId, targetIds[])` and `getBacklinks(userId, noteId)` to `notes.service.ts`. Add endpoints `PUT /notes/:id/links` and `GET /notes/:id/backlinks`. Add `GET /notes/graph` returning `{ nodes, edges }`.
3. Web — add custom TipTap `NoteLink` mark extension in `content-display.tsx` with `[[` trigger using `@tiptap/suggestion` + autocomplete dropdown querying note titles
4. On save in `note-detail-view.tsx`, extract all `[[note-id]]` marks from TipTap JSON → call `PUT /links`
5. Add "Backlinks" panel at bottom of `note-detail-view.tsx`
6. Create `components/productivity/notes/note-graph.tsx` using a force-directed graph lib (e.g., `react-force-graph`). Add "Graph View" toggle in `notes-view.tsx`.

**Files:** `schema.prisma`, `notes.service.ts`, `notes.controller.ts`, `content-display.tsx`, `note-detail-view.tsx`, `note-graph.tsx` (new), `packages/api-client/src/notes.ts`

---

## Verification

| Feature        | Test                                                                                              |
| -------------- | ------------------------------------------------------------------------------------------------- |
| Streaks        | `GET /lifestyle/analytics/streaks` returns correct streaks for a habit with known log data        |
| Daily Briefing | `GET /dashboard/briefing` returns all 3 sections; push notification arrives on device             |
| Weekly Digest  | Trigger `GET /cron/digest` with CRON_SECRET; confirm email received in Resend dashboard           |
| Calendar Sync  | `CalendarEvent` rows populate after sync; task with dueDate appears in Google Calendar            |
| Pomodoro       | Start session → DB row created; end → `durationSeconds` populated; task detail shows total        |
| Note Linking   | `[[` triggers autocomplete; save creates `NoteLink` row; backlinks panel populated; graph renders |

---

## Scope Decisions

- Calendar Sync: tasks → Google Calendar (write) + import Google Calendar events as read-only. Two-way conflict resolution is excluded.
- Note Linking: manual `[[wikilinks]]` only — no AI-suggested links.
- Weekly Digest: no per-user opt-out UI in first pass (env flag gate).
- AI Briefing: push notification delivery only in first pass (no email).
- Note Graph: read-only visualization, no editing from graph view.
