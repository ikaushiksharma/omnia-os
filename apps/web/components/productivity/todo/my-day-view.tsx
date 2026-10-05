'use client'

import { type TaskWithProject, tasksApi, type UpdateTaskInput } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { pageGutter } from '@repo/ui/components/page-header'
import { EmptyState, ErrorState, LoadingRows } from '@repo/ui/components/state'
import { cn } from '@repo/ui/lib/utils'
import { type QueryKey, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  Inbox,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Sun,
  X
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { PriorityBadge, priorityColor } from './priority'
import { QuickAddBar } from './quick-add-bar'
import { TaskEditSheet } from './task-edit-sheet'

const ROW =
  'group flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5 transition-colors hover:border-input'
const ROW_ACTIONS =
  'flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100'

// ── Midnight invalidation hook ────────────────────────────────────────────────

function useMyDayMidnightReset() {
  const queryClient = useQueryClient()
  useEffect(() => {
    const now = new Date()
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
    const ms = midnight.getTime() - now.getTime()
    const timer = setTimeout(() => {
      queryClient.invalidateQueries({ queryKey: ['my-day'] })
      queryClient.invalidateQueries({ queryKey: ['my-day-suggestions'] })
    }, ms)
    return () => clearTimeout(timer)
  }, [queryClient])
}

// ── Mutations ─────────────────────────────────────────────────────────────────

/**
 * Updates a task and optimistically drops it from the given lists. Rolls the lists back
 * and toasts on failure; refetches everything that could have changed afterwards.
 */
function useTaskUpdate(
  task: TaskWithProject,
  {
    removeFrom = [],
    invalidate,
    errorMessage
  }: { removeFrom?: QueryKey[]; invalidate: QueryKey[]; errorMessage: string }
) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: UpdateTaskInput) => tasksApi.updateTask(task.projectId, task.id, data),
    onMutate: async () => {
      await Promise.all(removeFrom.map((queryKey) => qc.cancelQueries({ queryKey })))
      const snapshots = removeFrom.map(
        (queryKey) => [queryKey, qc.getQueryData<TaskWithProject[]>(queryKey)] as const
      )
      for (const queryKey of removeFrom) {
        qc.setQueryData<TaskWithProject[]>(queryKey, (old) => old?.filter((t) => t.id !== task.id))
      }
      return { snapshots }
    },
    onError: (_err, _vars, ctx) => {
      for (const [queryKey, data] of ctx?.snapshots ?? []) qc.setQueryData(queryKey, data)
      toast.error(errorMessage)
    },
    onSettled: () => {
      for (const queryKey of invalidate) qc.invalidateQueries({ queryKey })
    }
  })
}

const AFTER_COMPLETE: QueryKey[] = [
  ['my-day'],
  ['my-day-suggestions'],
  ['inbox-tasks'],
  ['eisenhower'],
  ['completed-tasks'],
  ['calendar-tasks']
]

function useCompleteTask(task: TaskWithProject) {
  const qc = useQueryClient()
  const mutation = useTaskUpdate(task, {
    removeFrom: [['my-day'], ['inbox-tasks']],
    invalidate: [...AFTER_COMPLETE, ['project', task.projectId]],
    errorMessage: "Couldn't complete the task. Try again."
  })

  return {
    isPending: mutation.isPending,
    complete: () =>
      mutation.mutate(
        { completedAt: new Date().toISOString() },
        {
          onSuccess: () =>
            toast.success('Task completed', {
              action: {
                label: 'Undo',
                onClick: () => {
                  tasksApi
                    .updateTask(task.projectId, task.id, { completedAt: null })
                    .catch(() => toast.error("Couldn't undo. Reopen it from Completed."))
                    .finally(() => {
                      for (const queryKey of AFTER_COMPLETE) qc.invalidateQueries({ queryKey })
                    })
                }
              }
            })
        }
      )
  }
}

// ── Shared row parts ──────────────────────────────────────────────────────────

function CompleteToggle({
  task,
  onComplete,
  pending,
  tinted
}: {
  task: TaskWithProject
  onComplete: () => void
  pending: boolean
  tinted?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onComplete}
      disabled={pending}
      aria-label={`Complete ${task.title}`}
      className="group/check -m-1 flex size-7 shrink-0 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <span
        className={cn(
          'flex size-[18px] items-center justify-center rounded-full border-[1.5px] transition-colors',
          pending ? 'bg-current' : 'group-hover/check:bg-muted'
        )}
        style={{ color: tinted ? priorityColor(task.priority) : 'var(--muted-foreground)' }}
      >
        <Check
          className={cn(
            'size-3 transition-opacity',
            pending
              ? 'text-background opacity-100'
              : 'text-foreground opacity-0 group-hover/check:opacity-60'
          )}
          strokeWidth={3}
        />
      </span>
    </button>
  )
}

function ProjectChip({ project }: { project: TaskWithProject['project'] }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
      <span
        className="size-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: project.color }}
        aria-hidden
      />
      <span className="truncate">{project.name}</span>
    </span>
  )
}

function formatShortDate(iso: string) {
  return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric' })
}

// ── Suggestion chip ───────────────────────────────────────────────────────────

function SuggestionChip({ task }: { task: TaskWithProject }) {
  const commit = useTaskUpdate(task, {
    removeFrom: [['my-day-suggestions']],
    invalidate: [['my-day'], ['my-day-suggestions'], ['eisenhower']],
    errorMessage: "Couldn't add the task to My Day. Try again."
  })

  return (
    <Button
      variant="outline"
      size="xs"
      onClick={() => commit.mutate({ myDayDate: new Date().toISOString() })}
      disabled={commit.isPending}
      aria-label={`Add ${task.title} to My Day`}
      className="max-w-full"
    >
      <Plus />
      <span className="truncate">{task.title}</span>
    </Button>
  )
}

// ── My Day task row ───────────────────────────────────────────────────────────

function MyDayTaskRow({ task }: { task: TaskWithProject }) {
  const [editOpen, setEditOpen] = useState(false)
  const { complete, isPending } = useCompleteTask(task)

  const remove = useTaskUpdate(task, {
    removeFrom: [['my-day']],
    invalidate: [['my-day'], ['my-day-suggestions'], ['inbox-tasks'], ['eisenhower']],
    errorMessage: "Couldn't remove the task from My Day. Try again."
  })

  return (
    <li className={ROW}>
      <CompleteToggle task={task} onComplete={complete} pending={isPending} tinted />

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{task.title}</p>
        <div className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
          {task.project && <ProjectChip project={task.project} />}
          {task.priority && <PriorityBadge priority={task.priority} />}
          {task.isRecurring && (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <RotateCcw className="size-3" aria-hidden />
              Repeats
            </span>
          )}
          {task.labels.map((l) => (
            <span
              key={l}
              className="rounded bg-muted px-1.5 py-px text-xs font-medium text-muted-foreground"
            >
              {l}
            </span>
          ))}
        </div>
      </div>

      <div className={ROW_ACTIONS}>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setEditOpen(true)}
          aria-label={`Edit ${task.title}`}
          className="text-muted-foreground"
        >
          <Pencil />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => remove.mutate({ myDayDate: null })}
          disabled={remove.isPending}
          aria-label={`Remove ${task.title} from My Day`}
          className="text-muted-foreground hover:text-destructive"
        >
          <X />
        </Button>
      </div>

      <TaskEditSheet task={task} open={editOpen} onOpenChange={setEditOpen} />
    </li>
  )
}

// ── Inbox task row ────────────────────────────────────────────────────────────

function InboxTaskRow({ task }: { task: TaskWithProject }) {
  const [editOpen, setEditOpen] = useState(false)
  const { complete, isPending } = useCompleteTask(task)

  const commit = useTaskUpdate(task, {
    removeFrom: [['inbox-tasks']],
    invalidate: [['inbox-tasks'], ['my-day'], ['my-day-suggestions']],
    errorMessage: "Couldn't add the task to My Day. Try again."
  })

  return (
    <li className={ROW}>
      <CompleteToggle task={task} onComplete={complete} pending={isPending} />

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm">{task.title}</p>
        {(task.dueDate || task.priority) && (
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5">
            {task.dueDate && (
              <span className="text-xs text-muted-foreground tabular-nums">
                Due {formatShortDate(task.dueDate)}
              </span>
            )}
            {task.priority && <PriorityBadge priority={task.priority} />}
          </div>
        )}
      </div>

      <div className={ROW_ACTIONS}>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setEditOpen(true)}
          aria-label={`Edit ${task.title}`}
          className="text-muted-foreground"
        >
          <Pencil />
        </Button>
        <Button
          variant="outline"
          size="xs"
          onClick={() => commit.mutate({ myDayDate: new Date().toISOString() })}
          disabled={commit.isPending}
          aria-label={`Add ${task.title} to My Day`}
        >
          <Sun />
          My Day
        </Button>
      </div>

      <TaskEditSheet task={task} open={editOpen} onOpenChange={setEditOpen} />
    </li>
  )
}

// ── Completed task row ────────────────────────────────────────────────────────

function CompletedTaskRow({ task }: { task: TaskWithProject }) {
  const reopen = useTaskUpdate(task, {
    removeFrom: [['completed-tasks']],
    invalidate: [...AFTER_COMPLETE, ['project', task.projectId]],
    errorMessage: "Couldn't reopen the task. Try again."
  })

  const completedTime = task.completedAt
    ? new Date(task.completedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : null

  return (
    <li className={cn(ROW, 'bg-surface-sunken')}>
      <CheckCircle2 className="size-5 shrink-0 text-success" aria-hidden />

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-muted-foreground line-through">{task.title}</p>
        {completedTime && (
          <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
            Completed at {completedTime}
          </p>
        )}
      </div>

      <div className={ROW_ACTIONS}>
        <Button
          variant="outline"
          size="xs"
          onClick={() => reopen.mutate({ completedAt: null })}
          disabled={reopen.isPending}
          aria-label={`Reopen ${task.title}`}
        >
          <RotateCcw />
          Reopen
        </Button>
      </div>
    </li>
  )
}

// ── Section heading ───────────────────────────────────────────────────────────

function SectionLabel({
  icon: Icon,
  children,
  id
}: {
  icon: React.ElementType
  children: React.ReactNode
  id: string
}) {
  return (
    <h2 id={id} className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
      <Icon className="size-3.5" aria-hidden />
      {children}
    </h2>
  )
}

// ── Main view ─────────────────────────────────────────────────────────────────

export function MyDayView({ onOpenBacklog }: { onOpenBacklog?: () => void }) {
  useMyDayMidnightReset()
  const [completedExpanded, setCompletedExpanded] = useState(false)

  const {
    data: tasks = [],
    isLoading,
    isError,
    refetch
  } = useQuery({
    queryKey: ['my-day'],
    queryFn: tasksApi.getMyDay
  })

  const { data: suggestions = [] } = useQuery({
    queryKey: ['my-day-suggestions'],
    queryFn: tasksApi.getMyDaySuggestions
  })

  const { data: inboxTasks = [] } = useQuery({
    queryKey: ['inbox-tasks'],
    queryFn: tasksApi.getInboxTasks
  })

  const { data: completedTasks = [] } = useQuery({
    queryKey: ['completed-tasks'],
    queryFn: tasksApi.getCompletedTasks
  })

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const myDayIds = new Set(tasks.map((t) => t.id))
  // Personal tasks that aren't planned for today.
  const otherInbox = inboxTasks.filter(
    (t) => !myDayIds.has(t.id) && (!t.myDayDate || new Date(t.myDayDate) < today)
  )

  return (
    <div className={cn('flex max-w-3xl flex-col gap-6 pb-10', pageGutter)}>
      <QuickAddBar placeholder="Add a task for today" />

      {suggestions.length > 0 && (
        <section aria-labelledby="my-day-suggested" className="space-y-2">
          <SectionLabel icon={Sparkles} id="my-day-suggested">
            Due today, not planned yet
          </SectionLabel>
          <div className="flex flex-wrap gap-1.5">
            {suggestions.map((t) => (
              <SuggestionChip key={t.id} task={t} />
            ))}
          </div>
        </section>
      )}

      {isLoading ? (
        <LoadingRows rows={4} label="Loading today's tasks" />
      ) : isError ? (
        <ErrorState
          title="Couldn't load today's tasks"
          onRetry={() => refetch()}
          className="rounded-xl border"
        />
      ) : (
        <section aria-labelledby="my-day-today" className="space-y-2">
          <div className="flex items-baseline justify-between gap-3">
            <SectionLabel icon={Sun} id="my-day-today">
              Today
            </SectionLabel>
            {tasks.length > 0 && (
              <span className="text-xs text-muted-foreground tabular-nums">
                {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'} planned
              </span>
            )}
          </div>
          {tasks.length === 0 ? (
            <EmptyState
              compact
              icon={CalendarClock}
              title="Nothing planned for today"
              description="Type above to add a task, or pull one in from your backlog."
              action={
                onOpenBacklog && (
                  <Button variant="outline" size="sm" onClick={onOpenBacklog}>
                    <Inbox />
                    Add from backlog
                  </Button>
                )
              }
              className="rounded-xl border border-dashed"
            />
          ) : (
            <ul className="flex flex-col gap-1.5">
              {tasks.map((task) => (
                <MyDayTaskRow key={task.id} task={task} />
              ))}
            </ul>
          )}
        </section>
      )}

      {otherInbox.length > 0 && (
        <section aria-labelledby="my-day-personal" className="space-y-2">
          <SectionLabel icon={Inbox} id="my-day-personal">
            Personal tasks
          </SectionLabel>
          <ul className="flex flex-col gap-1.5">
            {otherInbox.map((task) => (
              <InboxTaskRow key={task.id} task={task} />
            ))}
          </ul>
        </section>
      )}

      {completedTasks.length > 0 && (
        <section className="space-y-2">
          <button
            type="button"
            onClick={() => setCompletedExpanded((v) => !v)}
            aria-expanded={completedExpanded}
            aria-controls="my-day-completed"
            className="flex items-center gap-1.5 rounded text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <ChevronRight
              className={cn('size-3.5 transition-transform', completedExpanded && 'rotate-90')}
              aria-hidden
            />
            Completed
            <span className="tabular-nums">({completedTasks.length})</span>
          </button>

          {completedExpanded && (
            <ul id="my-day-completed" className="flex flex-col gap-1.5">
              {completedTasks.map((task) => (
                <CompletedTaskRow key={task.id} task={task} />
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}
