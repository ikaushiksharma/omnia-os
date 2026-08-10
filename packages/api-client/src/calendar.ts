import { apiFetch } from './client'

export interface CalendarEvent {
  id: string
  userId: string
  googleEventId: string
  title: string
  description?: string | null
  startTime: string
  endTime: string
  allDay: boolean
  color?: string | null
  isTask: boolean
  taskId?: string | null
  createdAt: string
  updatedAt: string
}

export const calendarApi = {
  getEvents: () => apiFetch<CalendarEvent[]>('/productivity/calendar/events'),
  syncEvents: () => apiFetch<{ synced: number }>('/productivity/calendar/sync', { method: 'POST' })
}
