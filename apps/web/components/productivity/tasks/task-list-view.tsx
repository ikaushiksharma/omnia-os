'use client'

import { type Project, type Task, tasksApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@repo/ui/components/select'
import { EmptyState } from '@repo/ui/components/state'
import { Toggle } from '@repo/ui/components/toggle'
import { cn } from '@repo/ui/lib/utils'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ChevronDown, ChevronRight, ListTodo, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from './confirm-dialog'
import { PRIORITIES, PriorityBadge, priorityMeta } from './priority'
import { TaskDetailModal } from './task-detail-modal'

type SortKey = 'priority' | 'dueDate' | 'title' | 'column'

const SORT_LABELS: Record<SortKey, string> = {
  column: 'Column',
  priority: 'Priority',
  dueDate: 'Due date',
  title: 'Title'
}

const PRIORITY_ORDER = { urgent: 0, high: 1, medium: 2, low: 3 }

function sortTasks(tasks: Task[], sort: SortKey, project: Project): Task[] {
  return [...tasks].sort((a, b) => {
    if (sort === 'priority') {
      return (
        (PRIORITY_ORDER[a.priority as keyof typeof PRIORITY_ORDER] ?? 2) -
        (PRIORITY_ORDER[b.priority as keyof typeof PRIORITY_ORDER] ?? 2)
      )
    }
    if (sort === 'dueDate') {
      if (!a.dueDate && !b.dueDate) return 0
      if (!a.dueDate) return 1
      if (!b.dueDate) return -1
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
    }
    if (sort === 'column') {
      const colA = project.columns.findIndex((c) => c.id === a.columnId)
      const colB = project.columns.findIndex((c) => c.id === b.columnId)
      return colA - colB
    }
    return a.title.localeCompare(b.title)
  })
}

function TaskRow({
  task,
  project,
  onDeleted,
  onOpen
}: {
  task: Task
  project: Project
  onDeleted: (taskId: string) => void
  onOpen: () => void
}) {
  const qc = useQueryClient()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const col = project.columns.find((c) => c.id === task.columnId)
  const isOverdue = !!task.dueDate && new Date(task.dueDate) < new Date()

  const deleteMutation = useMutation({
    mutationFn: () => tasksApi.deleteTask(project.id, task.id),
    onSuccess: () => {
      onDeleted(task.id)
      qc.invalidateQueries({ queryKey: ['my-day'] })
      qc.invalidateQueries({ queryKey: ['eisenhower'] })
      qc.invalidateQueries({ queryKey: ['inbox-tasks'] })
    },
    onError: () => toast.error("Couldn't delete the task")
  })

  return (
    <div className="group relative flex border-b transition-colors last:border-b-0 hover:bg-muted">
      <button
        type="button"
        onClick={onOpen}
        className="flex min-w-0 flex-1 items-center gap-3 px-4 py-2.5 text-left outline-none focus-visible:bg-muted"
      >
        <span className="hidden w-24 shrink-0 items-center gap-1.5 truncate text-xs text-muted-foreground sm:flex">
          <span
            className="size-1.5 shrink-0 rounded-full"
            style={{ background: col?.color ?? 'var(--muted-foreground)' }}
            aria-hidden
          />
          <span className="truncate">{col?.name ?? 'No column'}</span>
        </span>

        <span className="min-w-0 flex-1 truncate text-sm">{task.title}</span>

        <span className="flex w-20 shrink-0 justify-end">
          <PriorityBadge priority={task.priority} />
        </span>

        <span
          className={cn(
            'w-16 shrink-0 text-right text-xs tabular-nums',
            isOverdue ? 'text-destructive' : 'text-muted-foreground'
          )}
        >
          {task.dueDate ? (
            <>
              {isOverdue && <span className="sr-only">Overdue, </span>}
              {new Date(task.dueDate).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric'
              })}
            </>
          ) : (
            <span aria-hidden>-</span>
          )}
        </span>

        <span className="hidden w-32 shrink-0 items-center gap-1 overflow-hidden md:flex">
          {task.labels.slice(0, 2).map((l) => (
            <span
              key={l}
              className="truncate rounded-md bg-muted px-1.5 py-0.5 text-xs text-muted-foreground"
            >
              {l}
            </span>
          ))}
        </span>
      </button>

      <div className="flex items-center pr-2">
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={`Delete ${task.title}`}
          onClick={() => setConfirmOpen(true)}
          disabled={deleteMutation.isPending}
          className="text-muted-foreground opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 hover:text-destructive [@media(hover:none)]:opacity-100"
        >
          <Trash2 />
        </Button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this task?"
        description={`"${task.title}" will be deleted. This can't be undone.`}
        confirmLabel="Delete task"
        onConfirm={() => deleteMutation.mutate()}
      />
    </div>
  )
}

export function TaskListView({
  project,
  onTaskDeleted
}: {
  project: Project
  onTaskDeleted: (taskId: string) => void
}) {
  const [sort, setSort] = useState<SortKey>('column')
  const [priorityFilter, setPriorityFilter] = useState<string>('all')
  const [groupByColumn, setGroupByColumn] = useState(true)
  const [openTaskId, setOpenTaskId] = useState<string | null>(null)
  const allTasks = project.columns.flatMap((c) => c.tasks ?? [])
  const filtered =
    priorityFilter === 'all' ? allTasks : allTasks.filter((t) => t.priority === priorityFilter)

  return (
    <div className="flex h-full flex-col gap-3 overflow-hidden px-4 py-4 sm:px-6 lg:px-8">
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
          <SelectTrigger size="sm" aria-label="Sort by">
            <span className="text-muted-foreground">Sort</span>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => (
              <SelectItem key={key} value={key}>
                {SORT_LABELS[key]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger size="sm" aria-label="Filter by priority">
            <span className="text-muted-foreground">Priority</span>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            {PRIORITIES.map((p) => (
              <SelectItem key={p} value={p}>
                {priorityMeta(p).label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Toggle
          size="sm"
          variant="outline"
          pressed={groupByColumn}
          onPressedChange={setGroupByColumn}
          className="px-2.5"
        >
          Group by column
        </Toggle>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border bg-card">
        {!allTasks.length ? (
          <EmptyState
            icon={ListTodo}
            title="No tasks yet"
            description="Add tasks from the board view to see them listed here."
          />
        ) : !filtered.length ? (
          <EmptyState
            compact
            title="No tasks match this filter"
            action={
              <Button variant="outline" size="sm" onClick={() => setPriorityFilter('all')}>
                Clear filter
              </Button>
            }
          />
        ) : (
          <>
            <div className="sticky top-0 z-10 flex items-center gap-3 border-b bg-card px-4 py-2 text-xs font-medium text-muted-foreground">
              <span className="hidden w-24 shrink-0 sm:block">Column</span>
              <span className="flex-1">Title</span>
              <span className="w-20 shrink-0 text-right">Priority</span>
              <span className="w-16 shrink-0 text-right">Due</span>
              <span className="hidden w-32 shrink-0 md:block">Labels</span>
              <span className="w-8 shrink-0" />
            </div>

            {groupByColumn
              ? project.columns.map((col) => {
                  const tasks = sortTasks(
                    filtered.filter((t) => t.columnId === col.id),
                    sort,
                    project
                  )
                  if (!tasks.length) return null
                  return (
                    <ColumnGroup
                      key={col.id}
                      col={col}
                      tasks={tasks}
                      project={project}
                      onTaskDeleted={onTaskDeleted}
                      onOpenTask={(id) => setOpenTaskId(id)}
                    />
                  )
                })
              : sortTasks(filtered, sort, project).map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    project={project}
                    onDeleted={onTaskDeleted}
                    onOpen={() => setOpenTaskId(task.id)}
                  />
                ))}
          </>
        )}
      </div>

      {openTaskId && (
        <TaskDetailModal
          taskId={openTaskId}
          project={project}
          onClose={() => setOpenTaskId(null)}
          onDeleted={(taskId) => {
            onTaskDeleted(taskId)
            setOpenTaskId(null)
          }}
          onUpdated={() => {}}
        />
      )}
    </div>
  )
}

function ColumnGroup({
  col,
  tasks,
  project,
  onTaskDeleted,
  onOpenTask
}: {
  col: { id: string; name: string; color: string | null }
  tasks: Task[]
  project: Project
  onTaskDeleted: (taskId: string) => void
  onOpenTask: (taskId: string) => void
}) {
  const [open, setOpen] = useState(true)
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 border-b bg-surface-sunken px-4 py-2 text-left transition-colors outline-none hover:bg-muted focus-visible:bg-muted"
      >
        {open ? (
          <ChevronDown className="size-3.5 text-muted-foreground" aria-hidden />
        ) : (
          <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden />
        )}
        <span
          className="size-2 rounded-full"
          style={{ background: col.color ?? 'var(--muted-foreground)' }}
          aria-hidden
        />
        <span className="text-xs font-semibold">{col.name}</span>
        <span className="text-xs text-muted-foreground tabular-nums">{tasks.length}</span>
      </button>
      {open &&
        tasks.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            project={project}
            onDeleted={onTaskDeleted}
            onOpen={() => onOpenTask(task.id)}
          />
        ))}
    </div>
  )
}
