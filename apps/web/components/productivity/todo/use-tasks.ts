'use client'

import {
  type CreateQuickTaskInput,
  type Project,
  type Task,
  type TaskWithProject,
  tasksApi,
  type UpdateTaskInput
} from '@repo/api-client'
import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

const OPEN = ['open-tasks']
const COMPLETED = ['completed-tasks']
/** Prefix of every `['project', id]` board. */
const PROJECT = ['project']

/** Saves run one at a time, so "complete" then "undo" always reach the server in that order. */
const SAVE = { mutationKey: ['tasks'], scope: { id: 'tasks' } }

/** One list of open tasks feeds My Day, Upcoming, All, the matrix, the calendar and Focus. */
export function useOpenTasks() {
  return useQuery({ queryKey: OPEN, queryFn: tasksApi.getOpenTasks })
}

export function useCompletedTasks() {
  return useQuery({ queryKey: COMPLETED, queryFn: tasksApi.getCompletedTasks })
}

export function useProjects() {
  return useQuery({ queryKey: ['projects'], queryFn: tasksApi.listProjects })
}

/** Refetches everything drawn from tasks. */
export function refreshTasks(qc: QueryClient) {
  // With saves still queued, the server's answer would undo them on screen. The last one refetches.
  if (qc.isMutating({ mutationKey: SAVE.mutationKey }) > 1) return
  for (const queryKey of [OPEN, COMPLETED, PROJECT, ['projects'], ['dashboard']]) {
    qc.invalidateQueries({ queryKey })
  }
}

/** Stops in-flight reads and returns a function that puts the caches back as they were. */
async function snapshot(qc: QueryClient) {
  const keys = [OPEN, COMPLETED, PROJECT]
  await Promise.all(keys.map((queryKey) => qc.cancelQueries({ queryKey })))
  const saved = keys.flatMap((queryKey) => qc.getQueriesData({ queryKey }))
  return () => {
    for (const [key, data] of saved) qc.setQueryData(key, data)
  }
}

function setBoardTasks(qc: QueryClient, change: (tasks: Task[]) => Task[]) {
  qc.setQueriesData<Project>(
    { queryKey: PROJECT },
    (project) =>
      project && {
        ...project,
        columns: project.columns.map((c) => ({ ...c, tasks: change(c.tasks ?? []) }))
      }
  )
}

function patchTasks(qc: QueryClient, ids: Set<string>, data: Partial<TaskWithProject>) {
  const patch = <T extends Task>(tasks: T[]) =>
    tasks.map((t) => (ids.has(t.id) ? { ...t, ...data } : t))
  const all = patch([
    ...(qc.getQueryData<TaskWithProject[]>(OPEN) ?? []),
    ...(qc.getQueryData<TaskWithProject[]>(COMPLETED) ?? [])
  ])
  // Completing or reopening moves a task from one list to the other.
  qc.setQueryData<TaskWithProject[]>(OPEN, (old) => old && all.filter((t) => !t.completedAt))
  qc.setQueryData<TaskWithProject[]>(
    COMPLETED,
    (old) =>
      old &&
      all
        .filter((t) => t.completedAt)
        .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))
  )
  setBoardTasks(qc, patch)
}

/** Changes one or many tasks. The screen updates at once and goes back if the save fails. */
export function useSaveTasks() {
  const qc = useQueryClient()
  return useMutation({
    ...SAVE,
    mutationFn: ({
      tasks,
      data
    }: {
      tasks: Pick<Task, 'id' | 'projectId'>[]
      data: UpdateTaskInput
    }) => Promise.all(tasks.map((t) => tasksApi.updateTask(t.projectId, t.id, data))),
    onMutate: async ({ tasks, data }) => {
      const undo = await snapshot(qc)
      // The project a task moves to is only known in full after the refetch.
      const { projectId: _moved, ...fields } = data
      patchTasks(qc, new Set(tasks.map((t) => t.id)), fields)
      return undo
    },
    onError: (_error, _input, undo) => {
      undo?.()
      toast.error("Couldn't save the change. Try again.")
    },
    onSettled: () => refreshTasks(qc)
  })
}

/** Completes tasks and offers an undo. */
export function useCompleteTasks() {
  const { mutate } = useSaveTasks()
  return (tasks: Task[]) => {
    mutate({ tasks, data: { completedAt: new Date().toISOString() } })
    toast.success(tasks.length === 1 ? 'Task completed' : `${tasks.length} tasks completed`, {
      action: { label: 'Undo', onClick: () => mutate({ tasks, data: { completedAt: null } }) }
    })
  }
}

/** Moves a task to another column of its project. */
export function useMoveToColumn() {
  const qc = useQueryClient()
  return useMutation({
    ...SAVE,
    // Past the end of any column, so the task lands last.
    mutationFn: ({ task, columnId }: { task: Task; columnId: string }) =>
      tasksApi.moveTask(task.projectId, task.id, { columnId, position: 9999 }),
    onMutate: async ({ task, columnId }) => {
      const undo = await snapshot(qc)
      patchTasks(qc, new Set([task.id]), { columnId })
      return undo
    },
    onError: (_error, _input, undo) => {
      undo?.()
      toast.error("Couldn't move the task. Try again.")
    },
    onSettled: () => refreshTasks(qc)
  })
}

export function useDeleteTasks() {
  const qc = useQueryClient()
  return useMutation({
    ...SAVE,
    mutationFn: (tasks: Task[]) =>
      Promise.all(tasks.map((t) => tasksApi.deleteTask(t.projectId, t.id))),
    onMutate: async (tasks) => {
      const undo = await snapshot(qc)
      const ids = new Set(tasks.map((t) => t.id))
      const drop = <T extends Task>(list: T[]) => list.filter((t) => !ids.has(t.id))
      for (const key of [OPEN, COMPLETED]) {
        qc.setQueryData<TaskWithProject[]>(key, (old) => old && drop(old))
      }
      setBoardTasks(qc, drop)
      return undo
    },
    onError: (_error, _tasks, undo) => {
      undo?.()
      toast.error("Couldn't delete that. Try again.")
    },
    onSettled: () => refreshTasks(qc)
  })
}

const UNSAVED = 'unsaved-'

/** A task shown before the server has answered. It has no real id yet, so it can't be changed. */
export function isUnsaved(task: Pick<Task, 'id'>) {
  return task.id.startsWith(UNSAVED)
}

/** Adds a personal task. It shows at once, so several can be typed in a row. */
export function useCreateTask() {
  const qc = useQueryClient()
  const create = useMutation({
    ...SAVE,
    mutationFn: tasksApi.createQuickTask,
    onMutate: async (input: CreateQuickTaskInput) => {
      const undo = await snapshot(qc)
      const now = new Date().toISOString()
      const draft: TaskWithProject = {
        description: null,
        notes: null,
        priority: 'medium',
        dueDate: null,
        dueTime: null,
        myDayDate: null,
        labels: [],
        isUrgent: false,
        isImportant: false,
        ...input,
        id: UNSAVED + crypto.randomUUID(),
        projectId: '',
        columnId: '',
        userId: '',
        position: 0,
        dayOrder: 0,
        subtasks: [],
        createdAt: now,
        updatedAt: now,
        completedAt: null,
        isRecurring: false,
        recurrenceRule: null,
        recurrenceParentId: null,
        project: { id: '', name: 'Personal', color: '#6366f1', isInbox: true },
        column: { name: 'Tasks' }
      }
      qc.setQueryData<TaskWithProject[]>(OPEN, (old) => old && [draft, ...old])
      return { undo, draftId: draft.id }
    },
    onSuccess: (task, _input, { draftId }) =>
      qc.setQueryData<TaskWithProject[]>(OPEN, (old) =>
        old?.map((t) => (t.id === draftId ? task : t))
      ),
    onError: (_error, input, context) => {
      context?.undo()
      toast.error(`Couldn't add "${input.title}"`, {
        action: { label: 'Try again', onClick: () => create.mutate(input) }
      })
    },
    onSettled: () => refreshTasks(qc)
  })
  return create
}

export function useOrderMyDay() {
  const qc = useQueryClient()
  return useMutation({
    ...SAVE,
    mutationFn: tasksApi.orderMyDay,
    onMutate: async (ids: string[]) => {
      const undo = await snapshot(qc)
      const place = new Map(ids.map((id, i) => [id, i]))
      qc.setQueryData<TaskWithProject[]>(OPEN, (old) =>
        old?.map((t) => ({ ...t, dayOrder: place.get(t.id) ?? t.dayOrder }))
      )
      return undo
    },
    onError: (_error, _ids, undo) => {
      undo?.()
      toast.error("Couldn't save the new order. Try again.")
    },
    onSettled: () => refreshTasks(qc)
  })
}
