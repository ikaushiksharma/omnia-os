import { apiFetch } from './client'

export interface LogFocusInput {
  /** Saving the same id twice changes nothing. */
  id: string
  startedAt: string
  endedAt: string
  /** Time the timer ran, without pauses. */
  durationSeconds: number
  completed: boolean
  taskId?: string
  habitId?: string
  today: string
}

export interface FocusOverview {
  today: string
  todaySeconds: number
  completedToday: number
  /** The last seven days, oldest first. */
  week: { date: string; seconds: number }[]
  sessions: {
    id: string
    startedAt: string
    durationSeconds: number
    completed: boolean
    /** What it was spent on, when that was set and still exists. */
    title: string | null
  }[]
  /** Time per task or habit over the same seven days, most first. */
  byTarget: { id: string; title: string; seconds: number }[]
}

export const focusApi = {
  logSession: (input: LogFocusInput) =>
    apiFetch<{ saved: boolean }>('/productivity/focus/sessions', {
      method: 'POST',
      body: JSON.stringify(input)
    }),

  getOverview: (today: string) => apiFetch<FocusOverview>(`/productivity/focus?today=${today}`)
}
