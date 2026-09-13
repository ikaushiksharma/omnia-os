import type { DayKey } from '@repo/core'

/**
 * React Query keys for the habit tracker, in one place so optimistic cache patches can't drift
 * from the queries they patch. Every key starts with `habits` so `habitKeys.all` invalidates
 * the lot (the dashboard card lives under `['dashboard']` and is patched separately).
 */
export const habitKeys = {
  all: ['habits'] as const,
  list: (includeArchived: boolean) => ['habits', 'list', includeArchived] as const,
  lists: ['habits', 'list'] as const,
  day: (date: DayKey, today: DayKey) => ['habits', 'day', date, today] as const,
  days: ['habits', 'day'] as const,
  logs: (from: DayKey, to: DayKey) => ['habits', 'logs', from, to] as const,
  allLogs: ['habits', 'logs'] as const,
  stats: (id: string, from: DayKey, to: DayKey, today: DayKey) =>
    ['habits', 'stats', id, from, to, today] as const,
  statsFor: (id: string) => ['habits', 'stats', id] as const,
  analytics: (from: DayKey, to: DayKey, today: DayKey) =>
    ['habits', 'analytics', from, to, today] as const,
  allAnalytics: ['habits', 'analytics'] as const,
  insight: (today: DayKey) => ['habits', 'insight', today] as const,
  reminders: ['habits', 'reminders'] as const
}

export const dashboardKey = ['dashboard'] as const
