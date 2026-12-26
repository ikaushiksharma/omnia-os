import { apiFetch } from './client'

// ── Types ─────────────────────────────────────────────────────────────────────

export interface RecurrenceRule {
  type: 'daily' | 'weekly' | 'monthly'
  interval: number
  daysOfWeek?: number[]
  dayOfMonth?: number
}

export interface Subtask {
  id: string
  title: string
  done: boolean
}

export interface Task {
  id: string
  projectId: string
  columnId: string
  userId: string
  title: string
  description: string | null
  notes: string | null
  priority: 'urgent' | 'high' | 'medium' | 'low'
  dueDate: string | null
  /** "HH:mm" on the due day. */
  dueTime: string | null
  position: number
  dayOrder: number
  subtasks: Subtask[]
  labels: string[]
  createdAt: string
  updatedAt: string

  // New fields
  isUrgent: boolean
  isImportant: boolean
  myDayDate: string | null
  completedAt: string | null
  isRecurring: boolean
  recurrenceRule: RecurrenceRule | null
  recurrenceParentId: string | null
}

export interface TaskWithProject extends Task {
  /** Personal tasks belong to the hidden inbox project. */
  project: { id: string; name: string; color: string; isInbox: boolean }
  column: { name: string }
}

export interface Column {
  id: string
  projectId: string
  name: string
  color: string | null
  position: number
  isCompleted: boolean
  tasks: Task[]
  createdAt: string
}

export interface Project {
  id: string
  userId: string
  name: string
  description: string | null
  color: string
  createdAt: string
  updatedAt: string
  columns: Column[]
}

export interface ProjectSummary {
  id: string
  userId: string
  name: string
  description: string | null
  color: string
  createdAt: string
  updatedAt: string
  columns: Pick<Column, 'id' | 'name' | 'color'>[]
  _count: { tasks: number }
}

export interface CreateProjectInput {
  name: string
  description?: string
  color?: string
}

export interface UpdateProjectInput {
  name?: string
  description?: string
  color?: string
}

export interface CreateColumnInput {
  name: string
  color?: string
}

export interface UpdateColumnInput {
  name?: string
  color?: string
  isCompleted?: boolean
}

export interface CreateTaskInput {
  columnId: string
  title: string
  description?: string
  priority?: string
  dueDate?: string
  labels?: string[]
  notes?: string
  isUrgent?: boolean
  isImportant?: boolean
  isRecurring?: boolean
  recurrenceRule?: RecurrenceRule
}

export interface UpdateTaskInput {
  projectId?: string
  dueTime?: string | null
  subtasks?: Subtask[]
  title?: string
  description?: string
  priority?: Task['priority']
  dueDate?: string | null
  labels?: string[]
  notes?: string | null
  isUrgent?: boolean
  isImportant?: boolean
  myDayDate?: string | null
  completedAt?: string | null
  isRecurring?: boolean
  recurrenceRule?: RecurrenceRule | null
}

export interface MoveTaskInput {
  columnId: string
  position: number
}

export interface CreateQuickTaskInput {
  title: string
  priority?: Task['priority']
  dueTime?: string
  labels?: string[]
  dueDate?: string
  myDayDate?: string
  isUrgent?: boolean
  isImportant?: boolean
}

export const tasksApi = {
  // Projects
  listProjects: () => apiFetch<ProjectSummary[]>('/productivity/projects'),

  createProject: (input: CreateProjectInput) =>
    apiFetch<Project>('/productivity/projects', {
      method: 'POST',
      body: JSON.stringify(input)
    }),

  getProject: (projectId: string) => apiFetch<Project>(`/productivity/projects/${projectId}`),

  updateProject: (projectId: string, input: UpdateProjectInput) =>
    apiFetch<Project>(`/productivity/projects/${projectId}`, {
      method: 'PATCH',
      body: JSON.stringify(input)
    }),

  deleteProject: (projectId: string) =>
    apiFetch(`/productivity/projects/${projectId}`, { method: 'DELETE' }),

  // Columns
  createColumn: (projectId: string, input: CreateColumnInput) =>
    apiFetch<Column>(`/productivity/projects/${projectId}/columns`, {
      method: 'POST',
      body: JSON.stringify(input)
    }),

  updateColumn: (projectId: string, columnId: string, input: UpdateColumnInput) =>
    apiFetch<Column>(`/productivity/projects/${projectId}/columns/${columnId}`, {
      method: 'PATCH',
      body: JSON.stringify(input)
    }),

  reorderColumns: (projectId: string, columnIds: string[]) =>
    apiFetch(`/productivity/projects/${projectId}/columns/reorder`, {
      method: 'POST',
      body: JSON.stringify({ columnIds })
    }),

  deleteColumn: (projectId: string, columnId: string) =>
    apiFetch(`/productivity/projects/${projectId}/columns/${columnId}`, {
      method: 'DELETE'
    }),

  // Tasks
  createTask: (projectId: string, input: CreateTaskInput) =>
    apiFetch<Task>(`/productivity/projects/${projectId}/tasks`, {
      method: 'POST',
      body: JSON.stringify(input)
    }),

  updateTask: (projectId: string, taskId: string, input: UpdateTaskInput) =>
    apiFetch<Task>(`/productivity/projects/${projectId}/tasks/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify(input)
    }),

  moveTask: (projectId: string, taskId: string, input: MoveTaskInput) =>
    apiFetch<Task>(`/productivity/projects/${projectId}/tasks/${taskId}/move`, {
      method: 'PATCH',
      body: JSON.stringify(input)
    }),

  deleteTask: (projectId: string, taskId: string) =>
    apiFetch(`/productivity/projects/${projectId}/tasks/${taskId}`, {
      method: 'DELETE'
    }),

  // ── To-do ─────────────────────────────────────────────────────────────────

  /** Every open task, personal ones included. All to-do views are filters over this list. */
  getOpenTasks: () => apiFetch<TaskWithProject[]>('/productivity/todo/open'),

  getCompletedTasks: () => apiFetch<TaskWithProject[]>('/productivity/todo/completed'),

  createQuickTask: (input: CreateQuickTaskInput) =>
    apiFetch<TaskWithProject>('/productivity/todo/tasks', {
      method: 'POST',
      body: JSON.stringify(input)
    }),

  orderMyDay: (taskIds: string[]) =>
    apiFetch('/productivity/todo/my-day/order', {
      method: 'POST',
      body: JSON.stringify({ taskIds })
    })
}
