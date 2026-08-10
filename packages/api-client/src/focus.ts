import { apiFetch } from './client'

export type SessionType = 'work' | 'short_break' | 'long_break'

export interface FocusSession {
  id: string
  userId: string
  taskId?: string | null
  startedAt: string
  endedAt?: string | null
  durationSeconds?: number | null
  sessionType: SessionType
  createdAt: string
  updatedAt: string
}

export interface DailyFocusStats {
  date: string
  totalFocusSeconds: number
  completedPomodoros: number
  sessionCount: number
}

export const focusApi = {
  start: (sessionType: SessionType = 'work', taskId?: string) =>
    apiFetch<FocusSession>('/productivity/focus/start', {
      method: 'POST',
      body: JSON.stringify({ sessionType, taskId })
    }),

  end: (sessionId: string) =>
    apiFetch<FocusSession>(`/productivity/focus/${sessionId}/end`, { method: 'POST' }),

  getHistory: (limit?: number) =>
    apiFetch<FocusSession[]>(`/productivity/focus/history${limit ? `?limit=${limit}` : ''}`),

  getDailyStats: () => apiFetch<DailyFocusStats>('/productivity/focus/daily-stats')
}
