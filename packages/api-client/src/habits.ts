import { apiFetch } from './client'

export interface Habit {
  id: string
  userId: string
  name: string
  type: 'boolean' | 'numeric'
  targetValue?: number
  frequencyType: 'daily' | 'specific_days' | 'times_per_week'
  frequencyValues: any
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'anytime'
  createdAt: string
  updatedAt: string
  logs: HabitLog[]
}

export interface HabitLog {
  id: string
  habitId: string
  userId: string
  date: string
  status: 'completed' | 'skipped' | 'failed'
  value?: number
  note?: string
  createdAt: string
  updatedAt: string
}

export const habitsApi = {
  create: (data: Partial<Habit>) =>
    apiFetch<Habit>('/lifestyle/habits', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  findAll: () => apiFetch<Habit[]>('/lifestyle/habits'),

  findOne: (id: string) => apiFetch<Habit>(`/lifestyle/habits/${id}`),

  update: (id: string, data: Partial<Habit>) =>
    apiFetch<Habit>(`/lifestyle/habits/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    }),

  remove: (id: string) =>
    apiFetch<{ success: boolean }>(`/lifestyle/habits/${id}`, {
      method: 'DELETE'
    }),

  logHabit: (id: string, data: Partial<HabitLog>) =>
    apiFetch<HabitLog>(`/lifestyle/habits/${id}/logs`, {
      method: 'POST',
      body: JSON.stringify(data)
    })
}

export const analyticsApi = {
  getHeatmap: (year?: number) =>
    apiFetch<{ date: string; count: number }[]>(
      `/lifestyle/analytics/heatmap${year ? `?year=${year}` : ''}`
    ),

  getTrends: () =>
    apiFetch<{ habitName: string; date: string; value: number }[]>('/lifestyle/analytics/trends'),

  getSummary: () =>
    apiFetch<{
      totalCompletions: number
      mostConsistentHabit: string | null
      mostSkippedHabit: string | null
    }>('/lifestyle/analytics/summary'),

  getStreaks: () =>
    apiFetch<
      {
        habitId: string
        habitName: string
        currentStreak: number
        longestStreak: number
        milestones: number[]
      }[]
    >('/lifestyle/analytics/streaks')
}

export const notificationsApi = {
  getVapidPublicKey: () =>
    apiFetch<{ publicKey: string }>('/communications/notifications/vapid-public-key'),

  subscribe: (data: { endpoint: string; p256dh: string; auth: string; reminderTime?: string }) =>
    apiFetch<{ success: boolean }>('/communications/notifications/subscribe', {
      method: 'POST',
      body: JSON.stringify(data)
    }),

  unsubscribe: (endpoint: string) =>
    apiFetch<{ success: boolean }>('/communications/notifications/unsubscribe', {
      method: 'DELETE',
      body: JSON.stringify({ endpoint })
    })
}
