import { apiFetch } from './client'
import type { HabitDayItem } from './habits'

export type TaskPriority = 'urgent' | 'high' | 'medium' | 'low'

/** One metric that the trend chart and the KPI tiles can both plot. */
export type ActivityMetric = 'tasksCompleted' | 'focusMinutes' | 'habitsCompleted' | 'notesTouched'

export interface ActivityPoint {
  date: string
  tasksCompleted: number
  tasksCreated: number
  focusMinutes: number
  habitsCompleted: number
  notesTouched: number
}

export interface MetricTrend {
  current: number
  previous: number
  deltaPercent: number
}

export type ActivityTrends = Record<ActivityMetric, MetricTrend>

export interface HeatmapDay {
  date: string
  count: number
  /** 0–4, pre-bucketed server-side against the window's max. */
  level: number
  breakdown: {
    tasks: number
    habits: number
    notes: number
    focusMinutes: number
  }
}

export interface AgendaEntry {
  kind: 'event' | 'task'
  id: string
  title: string
  startTime: string
  endTime: string | null
  allDay: boolean
  color: string | null
  priority: string | null
  projectId: string | null
  projectName: string | null
}

export interface DashboardProject {
  id: string
  name: string
  color: string | null
  tasksCount: number
  completedCount: number
  openCount: number
  progress: number
}

export interface DashboardData {
  range: { days: number; from: string; to: string }

  stats: {
    notesCount: number
    openTasksCount: number
    completedTasksCount: number
    projectsCount: number
    totalProjectTasks: number
    watchlistCount: number
    habitsCount: number
    unreadEmailsCount: number
  }

  tasks: {
    total: number
    open: number
    completed: number
    urgent: number
    overdue: number
    dueToday: number
    completedToday: number
    completionRate: number
    priorityBreakdown: Array<{ priority: TaskPriority; count: number }>
    eisenhower: { do: number; schedule: number; delegate: number; eliminate: number }
  }

  projects: DashboardProject[]
  agenda: AgendaEntry[]

  habits: {
    /** The day the habit feed is for — the browser's today when it was sent. */
    date: string
    total: number
    dueToday: number
    completedToday: number
    completionRate: number
    items: HabitDayItem[]
  }

  focus: {
    todayMinutes: number
    todaySessions: number
    todayPomodoros: number
    weekMinutes: number
    dailyGoalMinutes: number
    last7Days: Array<{ date: string; minutes: number }>
  }

  notes: {
    total: number
    recent: Array<{ id: number; title: string; tags: string[]; updatedAt: string }>
  }

  watchlist: { total: number; wantToWatch: number; watched: number }

  emails: {
    unread: number
    urgent: number
    recent: Array<{ id: string; subject: string; from: string; urgency: string | null }>
  }

  series: ActivityPoint[]
  trends: ActivityTrends
  heatmap: HeatmapDay[]
  streak: { current: number; best: number }
}

export interface ActivityResponse {
  range: { days: number; from: string; to: string }
  series: ActivityPoint[]
  trends: ActivityTrends
}

export interface DailyBriefing {
  greeting: string
  taskHighlights: { id: string; title: string; priority: string; dueDate?: string }[]
  habitReminders: { id: string; name: string }[]
  emailAlerts: { id: string; subject: string; fromEmail: string }[]
  summary: string
}

export const dashboardApi = {
  /** `today` is the browser's date so the habits block matches the Habit Tracker exactly. */
  getDashboardData: (days = 30, today?: string) =>
    apiFetch<DashboardData>(`/dashboard?days=${days}${today ? `&today=${today}` : ''}`),
  getActivity: (days = 30) => apiFetch<ActivityResponse>(`/dashboard/activity?days=${days}`),
  getBriefing: () => apiFetch<DailyBriefing>('/dashboard/briefing')
}
