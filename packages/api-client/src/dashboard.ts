import { apiFetch } from './client'

export interface DashboardData {
  stats: {
    notesCount: number
    openTasksCount: number
    completedTasksCount: number
    projectsCount: number
    totalProjectTasks: number
    watchlistCount: number
  }
  tasks: {
    total: number
    open: number
    completed: number
    urgent: number
    overdue: number
    priorityBreakdown: Array<{
      priority: 'urgent' | 'high' | 'medium' | 'low'
      count: number
    }>
  }
  projects: Array<{
    id: string
    name: string
    color: string | null
    tasksCount: number
  }>
}

export interface DailyBriefing {
  greeting: string
  taskHighlights: { id: string; title: string; priority: string; dueDate?: string }[]
  habitReminders: { id: string; name: string }[]
  emailAlerts: { id: string; subject: string; fromEmail: string }[]
  summary: string
}

export const dashboardApi = {
  getDashboardData: () => apiFetch<DashboardData>('/dashboard'),
  getBriefing: () => apiFetch<DailyBriefing>('/dashboard/briefing')
}
