import type {
  DayKey,
  DayOutcome,
  HabitColor,
  HabitFrequency,
  HabitLogStatus,
  HabitPause,
  HabitStats,
  HabitTimeOfDay,
  HabitType,
  Streak,
  UserLogStatus,
  WeeklyProgress
} from '@repo/core'
import { apiFetch } from './client'

export interface HabitReminder {
  /** `HH:00` in the user's zone. */
  reminderTime: string
  isEnabled: boolean
}

export interface Habit {
  id: string
  name: string
  description: string | null
  /** An emoji. */
  icon: string | null
  color: HabitColor | null
  type: HabitType
  targetValue: number | null
  unit: string | null
  stepValue: number | null
  frequencyType: HabitFrequency
  frequencyValues: number[] | number | null
  timeOfDay: HabitTimeOfDay
  startDate: DayKey
  position: number
  archivedAt: string | null
  presetKey: string | null
  category: string | null
  pauses: HabitPause[]
  reminder: HabitReminder | null
  createdAt: string
  updatedAt: string
}

export interface HabitLog {
  habitId: string
  date: DayKey
  status: HabitLogStatus
  value: number | null
  note: string | null
  updatedAt: string
}

export interface HabitDayItem {
  habit: Habit
  log: HabitLog | null
  outcome: DayOutcome
  streak: Streak
  weekly: WeeklyProgress | null
  needsAttention: boolean
}

export interface HabitDay {
  date: DayKey
  today: DayKey
  items: HabitDayItem[]
  summary: { total: number; done: number; remaining: number }
}

/** Returned by every log write, so the client can reconcile its optimistic state. */
export interface HabitLogResult {
  log: HabitLog | null
  outcome: DayOutcome
  streak: Streak
  weekly: WeeklyProgress | null
}

export interface HabitStatsResponse {
  habit: Habit
  today: DayKey
  stats: HabitStats
  from: DayKey
  to: DayKey
  outcomes: Record<DayKey, DayOutcome>
  weekdays: { weekday: number; completed: number; due: number; rate: number | null }[]
  journal: HabitLog[]
}

export interface CreateHabitInput {
  name: string
  description?: string | null
  icon?: string | null
  color?: HabitColor | null
  type: HabitType
  targetValue?: number | null
  unit?: string | null
  stepValue?: number | null
  frequencyType: HabitFrequency
  frequencyValues?: number[] | number | null
  timeOfDay?: HabitTimeOfDay
  startDate?: DayKey
  presetKey?: string | null
  category?: string | null
  /** `null` removes the reminder. */
  reminder?: HabitReminder | null
}

export type UpdateHabitInput = Partial<CreateHabitInput>

export interface UpsertLogInput {
  status?: UserLogStatus
  value?: number | null
  note?: string | null
}

export interface RemindersResponse {
  summary: HabitReminder | null
  habits: (HabitReminder & { habitId: string })[]
}

export interface Tally {
  completed: number
  due: number
  rate: number | null
}

export interface HabitAnalyticsOverview {
  today: DayKey
  from: DayKey
  to: DayKey
  summary: {
    rate: number | null
    previousRate: number | null
    completed: number
    due: number
    activeHabits: number
    bestCurrentStreak: { habitId: string; name: string; icon: string | null; streak: Streak } | null
    mostConsistent: {
      habitId: string
      name: string
      icon: string | null
      rate: number | null
    } | null
    needsAttention: {
      habitId: string
      name: string
      icon: string | null
      rate: number | null
    } | null
  }
  habits: (Tally & {
    habitId: string
    name: string
    icon: string | null
    color: HabitColor | null
    frequencyType: HabitFrequency
    currentStreak: Streak
    longestStreak: Streak
  })[]
  trend: (Tally & { date: DayKey })[]
  heatmap: { date: DayKey; completed: number; due: number; level: 0 | 1 | 2 | 3 | 4 }[]
  weekdays: (Tally & { weekday: number })[]
  timeOfDay: (Tally & { timeOfDay: HabitTimeOfDay })[]
}

export interface HabitInsight {
  weekStart: DayKey
  weekEnd: DayKey
  text: string
  source: 'ai' | 'summary' | 'cache' | 'empty'
}

const qs = (params: Record<string, string | number | boolean | undefined | null>) => {
  const search = new URLSearchParams()
  for (const [k, v] of Object.entries(params))
    if (v !== undefined && v !== null) search.set(k, String(v))
  const s = search.toString()
  return s ? `?${s}` : ''
}

const json = (method: string, body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body)
})

const BASE = '/lifestyle/habits'

export const habitsApi = {
  list: (includeArchived = false) =>
    apiFetch<Habit[]>(`${BASE}${qs({ includeArchived: includeArchived || undefined })}`),
  get: (id: string) => apiFetch<Habit>(`${BASE}/${id}`),
  create: (input: CreateHabitInput) => apiFetch<Habit>(BASE, json('POST', input)),
  update: (id: string, input: UpdateHabitInput) =>
    apiFetch<Habit>(`${BASE}/${id}`, json('PATCH', input)),
  remove: (id: string) => apiFetch<{ id: string }>(`${BASE}/${id}`, json('DELETE')),
  archive: (id: string) => apiFetch<Habit>(`${BASE}/${id}/archive`, json('POST')),
  unarchive: (id: string) => apiFetch<Habit>(`${BASE}/${id}/unarchive`, json('POST')),
  reorder: (ids: string[]) => apiFetch<Habit[]>(`${BASE}/reorder`, json('PATCH', { ids })),

  /** Without `to`, the break lasts until the habits are resumed. */
  pause: (ids: string[], from: DayKey, to?: DayKey) =>
    apiFetch<Habit[]>(`${BASE}/pause`, json('PATCH', { ids, from, to })),
  resume: (ids: string[]) => apiFetch<Habit[]>(`${BASE}/resume`, json('PATCH', { ids })),

  /** The habits listed on `date`, with log, outcome, streak and weekly progress. */
  day: (params: { date?: DayKey; today: DayKey }) => apiFetch<HabitDay>(`${BASE}/day${qs(params)}`),
  logs: (params: { from: DayKey; to: DayKey; habitId?: string }) =>
    apiFetch<HabitLog[]>(`${BASE}/logs${qs(params)}`),
  stats: (id: string, params: { from?: DayKey; to?: DayKey; today: DayKey }) =>
    apiFetch<HabitStatsResponse>(`${BASE}/${id}/stats${qs(params)}`),

  upsertLog: (id: string, date: DayKey, input: UpsertLogInput, today: DayKey) =>
    apiFetch<HabitLogResult>(`${BASE}/${id}/logs/${date}${qs({ today })}`, json('PUT', input)),
  clearLog: (id: string, date: DayKey, today: DayKey) =>
    apiFetch<HabitLogResult>(`${BASE}/${id}/logs/${date}${qs({ today })}`, json('DELETE')),

  reminders: () => apiFetch<RemindersResponse>(`${BASE}/reminders`),
  setReminder: (input: HabitReminder & { habitId?: string | null }) =>
    apiFetch<HabitReminder>(`${BASE}/reminders`, json('PUT', input))
}

export const habitAnalyticsApi = {
  overview: (params: { from?: DayKey; to?: DayKey; today: DayKey }) =>
    apiFetch<HabitAnalyticsOverview>(`/lifestyle/analytics/overview${qs(params)}`),
  insight: (today: DayKey) => apiFetch<HabitInsight>(`/lifestyle/analytics/insight${qs({ today })}`)
}

const NOTIFY = '/communications/notifications'

export const notificationsApi = {
  getVapidPublicKey: () => apiFetch<{ publicKey: string }>(`${NOTIFY}/vapid-public-key`),
  subscribe: (data: { endpoint: string; p256dh: string; auth: string; reminderTime?: string }) =>
    apiFetch<{ success: boolean }>(`${NOTIFY}/subscribe`, json('POST', data)),
  unsubscribe: (endpoint: string) =>
    apiFetch<{ success: boolean }>(`${NOTIFY}/unsubscribe`, json('DELETE', { endpoint })),
  status: (endpoint: string) =>
    apiFetch<{ subscribed: boolean }>(`${NOTIFY}/subscription${qs({ endpoint })}`),
  test: () => apiFetch<{ sent: number }>(`${NOTIFY}/test`, json('POST'))
}
