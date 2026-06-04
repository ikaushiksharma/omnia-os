import { apiFetch } from "./client";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface RecurrenceRule {
  type: "daily" | "weekly" | "monthly";
  interval: number;
  daysOfWeek?: number[];
  dayOfMonth?: number;
}

export interface Task {
  id: string;
  projectId: string;
  columnId: string;
  userId: string;
  title: string;
  description: string | null;
  notes: string | null;
  priority: "urgent" | "high" | "medium" | "low";
  dueDate: string | null;
  position: number;
  labels: string[];
  createdAt: string;
  updatedAt: string;

  // New fields
  isUrgent: boolean;
  isImportant: boolean;
  myDayDate: string | null;
  completedAt: string | null;
  isRecurring: boolean;
  recurrenceRule: RecurrenceRule | null;
  recurrenceParentId: string | null;
}

export interface TaskWithProject extends Task {
  project: { id: string; name: string; color: string };
}

/** A task enriched with project + column info, returned by the calendar endpoint. */
export interface CalendarTask extends Task {
  project: { id: string; name: string; color: string };
  column: { name: string };
}

export interface Column {
  id: string;
  projectId: string;
  name: string;
  color: string | null;
  position: number;
  isCompleted: boolean;
  tasks: Task[];
  createdAt: string;
}

export interface Project {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  color: string;
  createdAt: string;
  updatedAt: string;
  columns: Column[];
}

export interface ProjectSummary {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  color: string;
  createdAt: string;
  updatedAt: string;
  columns: Pick<Column, "id" | "name" | "color">[];
  _count: { tasks: number };
}

export interface CreateProjectInput {
  name: string;
  description?: string;
  color?: string;
}

export interface UpdateProjectInput {
  name?: string;
  description?: string;
  color?: string;
}

export interface CreateColumnInput {
  name: string;
  color?: string;
}

export interface UpdateColumnInput {
  name?: string;
  color?: string;
  isCompleted?: boolean;
}

export interface CreateTaskInput {
  columnId: string;
  title: string;
  description?: string;
  priority?: string;
  dueDate?: string;
  labels?: string[];
  notes?: string;
  isUrgent?: boolean;
  isImportant?: boolean;
  isRecurring?: boolean;
  recurrenceRule?: RecurrenceRule;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  priority?: string;
  dueDate?: string | null;
  labels?: string[];
  notes?: string | null;
  isUrgent?: boolean;
  isImportant?: boolean;
  myDayDate?: string | null;
  completedAt?: string | null;
  isRecurring?: boolean;
  recurrenceRule?: RecurrenceRule | null;
}

export interface MoveTaskInput {
  columnId: string;
  position: number;
}

export interface CreateQuickTaskInput {
  title: string;
  dueDate?: string;
  isUrgent?: boolean;
  isImportant?: boolean;
}

export const tasksApi = {
  // Projects
  listProjects: () => apiFetch<ProjectSummary[]>("/productivity/projects"),

  createProject: (input: CreateProjectInput) =>
    apiFetch<Project>("/productivity/projects", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  getProject: (projectId: string) => apiFetch<Project>(`/productivity/projects/${projectId}`),

  updateProject: (projectId: string, input: UpdateProjectInput) =>
    apiFetch<Project>(`/productivity/projects/${projectId}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    }),

  deleteProject: (projectId: string) =>
    apiFetch(`/productivity/projects/${projectId}`, { method: "DELETE" }),

  // Columns
  createColumn: (projectId: string, input: CreateColumnInput) =>
    apiFetch<Column>(`/productivity/projects/${projectId}/columns`, {
      method: "POST",
      body: JSON.stringify(input),
    }),

  updateColumn: (projectId: string, columnId: string, input: UpdateColumnInput) =>
    apiFetch<Column>(`/productivity/projects/${projectId}/columns/${columnId}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    }),

  reorderColumns: (projectId: string, columnIds: string[]) =>
    apiFetch(`/productivity/projects/${projectId}/columns/reorder`, {
      method: "POST",
      body: JSON.stringify({ columnIds }),
    }),

  deleteColumn: (projectId: string, columnId: string) =>
    apiFetch(`/productivity/projects/${projectId}/columns/${columnId}`, {
      method: "DELETE",
    }),

  // Tasks
  createTask: (projectId: string, input: CreateTaskInput) =>
    apiFetch<Task>(`/productivity/projects/${projectId}/tasks`, {
      method: "POST",
      body: JSON.stringify(input),
    }),

  updateTask: (projectId: string, taskId: string, input: UpdateTaskInput) =>
    apiFetch<Task>(`/productivity/projects/${projectId}/tasks/${taskId}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    }),

  moveTask: (projectId: string, taskId: string, input: MoveTaskInput) =>
    apiFetch<Task>(`/productivity/projects/${projectId}/tasks/${taskId}/move`, {
      method: "PATCH",
      body: JSON.stringify(input),
    }),

  deleteTask: (projectId: string, taskId: string) =>
    apiFetch(`/productivity/projects/${projectId}/tasks/${taskId}`, {
      method: "DELETE",
    }),

  // ── My Day ────────────────────────────────────────────────────────────────

  getMyDay: () => apiFetch<Task[]>("/productivity/todo/my-day"),

  getMyDaySuggestions: () => apiFetch<Task[]>("/productivity/todo/my-day/suggestions"),

  // ── Eisenhower Matrix ─────────────────────────────────────────────────────

  getEisenhowerTasks: () => apiFetch<TaskWithProject[]>("/productivity/todo/matrix"),

  // ── Inbox / quick tasks ───────────────────────────────────────────────────

  createQuickTask: (input: CreateQuickTaskInput) =>
    apiFetch<TaskWithProject>("/productivity/todo/tasks", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  getInboxTasks: () => apiFetch<TaskWithProject[]>("/productivity/todo/tasks"),

  getCompletedTasks: () => apiFetch<TaskWithProject[]>("/productivity/todo/completed"),

  // ── Backlog ──────────────────────────────────────────────────────────────

  /** Returns all uncompleted tasks across all non-inbox projects. */
  getBacklogTasks: () => apiFetch<TaskWithProject[]>("/productivity/todo/backlog"),

  // ── Calendar ─────────────────────────────────────────────────────────────

  /** Returns all non-completed tasks with a due date, enriched for calendar rendering. */
  getCalendarTasks: () => apiFetch<CalendarTask[]>("/productivity/todo/calendar"),
};
