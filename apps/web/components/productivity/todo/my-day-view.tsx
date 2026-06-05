'use client'

import { useEffect, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { tasksApi, type Task, type TaskWithProject } from '@repo/api-client'
import {
  Sun,
  Plus,
  CalendarClock,
  Sparkles,
  Circle,
  CheckCircle2,
  X,
  RotateCcw,
  Clock,
  Inbox,
  Pencil,
  ChevronDown,
  ChevronRight,
  Flag
} from 'lucide-react'
import { cn } from '@repo/ui/lib/utils'
import { AddFromBacklogSheet } from './add-from-backlog-sheet'
import { QuickAddBar } from './quick-add-bar'
import { TaskEditSheet } from './task-edit-sheet'

const PRIORITY_COLOR_BADGES: Record<string, string> = {
  urgent: 'bg-red-500/10 text-red-500 border-red-500/20',
  high: 'bg-orange-500/10 text-orange-500 border-orange-500/20',
  medium: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20',
  low: 'bg-green-500/10 text-green-500 border-green-500/20'
}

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

// ── Suggestion chip ───────────────────────────────────────────────────────────

function SuggestionChip({ task }: { task: TaskWithProject }) {
  const qc = useQueryClient()
  const commit = useMutation({
    mutationFn: () =>
      tasksApi.updateTask(task.projectId, task.id, { myDayDate: new Date().toISOString() }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-day'] })
      qc.invalidateQueries({ queryKey: ['my-day-suggestions'] })
      qc.invalidateQueries({ queryKey: ['eisenhower'] })
    }
  })

  return (
    <button
      type="button"
      onClick={() => commit.mutate()}
      disabled={commit.isPending}
      className="flex items-center gap-1.5 rounded-full border border-border/50 bg-muted/30 px-3 py-1 text-xs hover:bg-primary/10 hover:border-primary/40 hover:text-primary transition-all disabled:opacity-50"
    >
      <Plus className="h-3 w-3" />
      {task.title}
    </button>
  )
}

// ── Task row ──────────────────────────────────────────────────────────────────

function MyDayTaskRow({
  task,
  onCompleted
}: {
  task: TaskWithProject
  onCompleted: (taskId: string) => void
}) {
  const qc = useQueryClient()
  const [editOpen, setEditOpen] = useState(false)

  const complete = useMutation({
    mutationFn: () =>
      tasksApi.updateTask(task.projectId, task.id, { completedAt: new Date().toISOString() }),
    onSuccess: () => {
      onCompleted(task.id)
      qc.invalidateQueries({ queryKey: ['my-day'] })
      qc.invalidateQueries({ queryKey: ['eisenhower'] })
      qc.invalidateQueries({ queryKey: ['inbox-tasks'] })
      qc.invalidateQueries({ queryKey: ['project', task.projectId] })
      qc.invalidateQueries({ queryKey: ['completed-tasks'] })
    }
  })

  const remove = useMutation({
    mutationFn: () => tasksApi.updateTask(task.projectId, task.id, { myDayDate: null }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-day'] })
      qc.invalidateQueries({ queryKey: ['my-day-suggestions'] })
      qc.invalidateQueries({ queryKey: ['eisenhower'] })
    }
  })

  const PRIORITY_COLORS: Record<string, string> = {
    urgent: 'text-red-500',
    high: 'text-orange-400',
    medium: 'text-yellow-400',
    low: 'text-green-400'
  }

  return (
    <>
      <div className="group flex items-center gap-3 rounded-xl border border-border/40 bg-card/50 px-4 py-3 hover:bg-card/80 transition-all">
        <button
          type="button"
          onClick={() => complete.mutate()}
          disabled={complete.isPending}
          className={cn(
            'shrink-0 transition-colors',
            PRIORITY_COLORS[task.priority] ?? 'text-muted-foreground',
            'hover:text-primary'
          )}
        >
          {complete.isPending ? (
            <CheckCircle2 className="h-5 w-5 opacity-50" />
          ) : (
            <Circle className="h-5 w-5" />
          )}
        </button>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{task.title}</p>
          <div className="flex items-center gap-2 mt-0.5">
            {task.project && (
              <span className="flex items-center gap-1 text-[10px] font-medium text-muted-foreground bg-muted/40 border border-border/30 rounded px-1.5 py-0.5">
                <span
                  className="h-1.5 w-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: task.project.color }}
                />
                {task.project.name}
              </span>
            )}
            {task.priority && (
              <span
                className={cn(
                  'inline-flex items-center gap-1 text-[10px] font-medium rounded px-1.5 py-0.5 border border-border/30 capitalize',
                  PRIORITY_COLOR_BADGES[task.priority] ?? 'bg-muted/40 text-muted-foreground'
                )}
              >
                <Flag className="h-2.5 w-2.5 shrink-0" />
                {task.priority}
              </span>
            )}
            {task.isRecurring && (
              <span className="flex items-center gap-0.5 text-[11px] text-muted-foreground">
                <RotateCcw className="h-3 w-3" />
                Recurring
              </span>
            )}
            {task.description && (
              <span className="text-[11px] text-muted-foreground/60 truncate max-w-40">
                {task.description}
              </span>
            )}
            {task.labels.map((l) => (
              <span
                key={l}
                className="rounded-full bg-primary/10 text-primary/70 px-1.5 py-0.5 text-[10px] font-medium"
              >
                {l}
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all shrink-0">
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded"
            title="Edit task"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => remove.mutate()}
            disabled={remove.isPending}
            className="text-muted-foreground hover:text-destructive transition-all p-1 rounded"
            title="Remove from My Day"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {editOpen && <TaskEditSheet task={task} onClose={() => setEditOpen(false)} />}
    </>
  )
}

// ── Inbox task row ────────────────────────────────────────────────────────────

function InboxTaskRow({
  task,
  onCompleted
}: {
  task: TaskWithProject
  onCompleted: (taskId: string) => void
}) {
  const qc = useQueryClient()
  const [editOpen, setEditOpen] = useState(false)

  const complete = useMutation({
    mutationFn: () =>
      tasksApi.updateTask(task.projectId, task.id, { completedAt: new Date().toISOString() }),
    onSuccess: () => {
      onCompleted(task.id)
      qc.invalidateQueries({ queryKey: ['inbox-tasks'] })
      qc.invalidateQueries({ queryKey: ['eisenhower'] })
      qc.invalidateQueries({ queryKey: ['my-day'] })
      qc.invalidateQueries({ queryKey: ['project', task.projectId] })
      qc.invalidateQueries({ queryKey: ['completed-tasks'] })
    }
  })

  const commitToMyDay = useMutation({
    mutationFn: () =>
      tasksApi.updateTask(task.projectId, task.id, { myDayDate: new Date().toISOString() }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inbox-tasks'] })
      qc.invalidateQueries({ queryKey: ['my-day'] })
      qc.invalidateQueries({ queryKey: ['my-day-suggestions'] })
    }
  })

  return (
    <>
      <div className="group flex items-center gap-3 rounded-xl border border-border/30 bg-card/30 px-4 py-3 hover:bg-card/60 transition-all">
        <button
          type="button"
          onClick={() => complete.mutate()}
          disabled={complete.isPending}
          className="shrink-0 text-muted-foreground/50 hover:text-primary transition-colors"
        >
          {complete.isPending ? (
            <CheckCircle2 className="h-5 w-5 opacity-50" />
          ) : (
            <Circle className="h-5 w-5" />
          )}
        </button>

        <div className="flex-1 min-w-0">
          <p className="text-sm truncate">{task.title}</p>
          <div className="flex items-center gap-2 mt-0.5">
            {task.dueDate && (
              <span className="text-[11px] text-muted-foreground">
                {new Date(task.dueDate).toLocaleDateString([], { month: 'short', day: 'numeric' })}
              </span>
            )}
            {task.priority && (
              <span
                className={cn(
                  'inline-flex items-center gap-1 text-[10px] font-medium rounded px-1.5 py-0.5 border border-border/30 capitalize',
                  PRIORITY_COLOR_BADGES[task.priority] ?? 'bg-muted/40 text-muted-foreground'
                )}
              >
                <Flag className="h-2.5 w-2.5 shrink-0" />
                {task.priority}
              </span>
            )}
            {task.description && (
              <span className="text-[11px] text-muted-foreground/60 truncate max-w-40">
                {task.description}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-all">
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            title="Edit task"
            className="text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 rounded-md border border-border/40 px-1.5 py-0.5 text-xs"
          >
            <Pencil className="h-3 w-3" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => commitToMyDay.mutate()}
            disabled={commitToMyDay.isPending}
            title="Add to My Day"
            className="text-xs text-muted-foreground hover:text-amber-500 transition-colors flex items-center gap-1 rounded-md border border-border/40 px-1.5 py-0.5"
          >
            <Sun className="h-3 w-3" />
            My Day
          </button>
        </div>
      </div>

      {editOpen && <TaskEditSheet task={task} onClose={() => setEditOpen(false)} />}
    </>
  )
}

// ── Completed task row ────────────────────────────────────────────────────────

function CompletedTaskRow({ task }: { task: TaskWithProject }) {
  const qc = useQueryClient()

  const reopen = useMutation({
    mutationFn: () => tasksApi.updateTask(task.projectId, task.id, { completedAt: null }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['completed-tasks'] })
      qc.invalidateQueries({ queryKey: ['inbox-tasks'] })
      qc.invalidateQueries({ queryKey: ['my-day'] })
      qc.invalidateQueries({ queryKey: ['eisenhower'] })
      qc.invalidateQueries({ queryKey: ['project', task.projectId] })
    }
  })

  const completedTime = task.completedAt
    ? new Date(task.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null

  return (
    <div className="group flex items-center gap-3 rounded-xl border border-border/20 bg-muted/10 px-4 py-3 hover:bg-card/40 transition-all">
      <CheckCircle2 className="h-5 w-5 shrink-0 text-green-500/60" />

      <div className="flex-1 min-w-0">
        <p className="text-sm line-through text-muted-foreground/60 truncate">{task.title}</p>
        <div className="flex items-center gap-2 mt-0.5">
          {completedTime && (
            <span className="text-[11px] text-muted-foreground/50">
              Completed at {completedTime}
            </span>
          )}
          {task.labels.map((l) => (
            <span
              key={l}
              className="rounded-full bg-muted/40 text-muted-foreground/50 px-1.5 py-0.5 text-[10px] font-medium"
            >
              {l}
            </span>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={() => reopen.mutate()}
        disabled={reopen.isPending}
        title="Reopen task"
        className="opacity-0 group-hover:opacity-100 flex items-center gap-1 rounded-md border border-border/40 px-1.5 py-0.5 text-xs text-muted-foreground hover:text-foreground hover:border-border/70 transition-all shrink-0"
      >
        {reopen.isPending ? (
          <CheckCircle2 className="h-3 w-3 animate-spin" />
        ) : (
          <RotateCcw className="h-3 w-3" />
        )}
        Reopen
      </button>
    </div>
  )
}

// ── Main view ─────────────────────────────────────────────────────────────────

export function MyDayView() {
  useMyDayMidnightReset()
  const [addOpen, setAddOpen] = useState(false)
  const [justCompleted, setJustCompleted] = useState<Set<string>>(new Set())
  const [completedExpanded, setCompletedExpanded] = useState(false)

  const { data: tasks = [], isLoading } = useQuery({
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

  const visibleTasks = tasks.filter((t) => !justCompleted.has(t.id))
  // Inbox tasks not already showing in My Day (i.e. myDayDate is null or past)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const visibleInbox = inboxTasks.filter(
    (t) =>
      !justCompleted.has(t.id) &&
      !visibleTasks.some((mt) => mt.id === t.id) &&
      (!t.myDayDate || new Date(t.myDayDate) < today)
  )

  const dateLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  })

  return (
    <div className="flex flex-col h-full max-w-2xl mx-auto py-8 px-4 gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 text-amber-500 mb-1">
            <Sun className="h-5 w-5" />
            <span className="text-sm font-medium">My Day</span>
          </div>
          <h1 className="text-2xl font-semibold text-foreground">{dateLabel}</h1>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="flex items-center gap-1.5 rounded-lg bg-muted/40 border border-border/40 text-muted-foreground hover:text-foreground hover:bg-muted/70 px-3 py-1.5 text-sm transition-all"
        >
          <Plus className="h-4 w-4" />
          From backlog
        </button>
      </div>

      {/* Quick add */}
      <QuickAddBar placeholder="Add a personal task…" />

      {/* Suggestions */}
      {suggestions.length > 0 && (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-medium text-amber-500">
            <Sparkles className="h-3.5 w-3.5" />
            Suggested for today (due today)
          </div>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((t) => (
              <SuggestionChip key={t.id} task={t} />
            ))}
          </div>
        </div>
      )}

      {/* My Day task list */}
      {isLoading ? (
        <div className="flex flex-col gap-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-14 rounded-xl bg-muted/30 animate-pulse" />
          ))}
        </div>
      ) : visibleTasks.length === 0 && visibleInbox.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center gap-3">
          <CalendarClock className="h-10 w-10 text-muted-foreground/30" />
          <p className="text-sm text-muted-foreground">
            Nothing planned for today yet.
            <br />
            Type above to add a task or pull from your backlog.
          </p>
        </div>
      ) : (
        <>
          {visibleTasks.length > 0 && (
            <div className="flex flex-col gap-2">
              {visibleTasks.map((task) => (
                <MyDayTaskRow
                  key={task.id}
                  task={task}
                  onCompleted={(id) => setJustCompleted((s) => new Set([...s, id]))}
                />
              ))}
            </div>
          )}

          {/* Inbox section */}
          {visibleInbox.length > 0 && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Inbox className="h-3.5 w-3.5" />
                Personal tasks
              </div>
              {visibleInbox.map((task) => (
                <InboxTaskRow
                  key={task.id}
                  task={task}
                  onCompleted={(id) => setJustCompleted((s) => new Set([...s, id]))}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Count */}
      {visibleTasks.length + visibleInbox.length > 0 && (
        <p className="text-xs text-muted-foreground text-center">
          {visibleTasks.length + visibleInbox.length} task
          {visibleTasks.length + visibleInbox.length !== 1 ? 's' : ''} today
        </p>
      )}

      {/* Completed tasks */}
      {completedTasks.length > 0 && (
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => setCompletedExpanded((v) => !v)}
            className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            {completedExpanded ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
            <CheckCircle2 className="h-3.5 w-3.5 text-green-500/70" />
            Completed ({completedTasks.length})
          </button>

          {completedExpanded && (
            <div className="flex flex-col gap-1.5">
              {completedTasks.map((task) => (
                <CompletedTaskRow key={task.id} task={task} />
              ))}
            </div>
          )}
        </div>
      )}

      {addOpen && <AddFromBacklogSheet onClose={() => setAddOpen(false)} />}
    </div>
  )
}
