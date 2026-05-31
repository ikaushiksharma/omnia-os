'use client'

import { type Project, type Task, tasksApi } from '@repo/api-client'
import { cn } from '@repo/ui/lib/utils'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  AlignLeft,
  CalendarDays,
  Check,
  FileText,
  Flag,
  Loader2,
  Star,
  Sun,
  Tag,
  Trash2,
  X
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { RecurrencePicker } from '@/components/productivity/todo/recurrence-picker'

// ─── Constants ────────────────────────────────────────────────────────────────

const PRIORITY_OPTIONS = [
  {
    value: 'urgent',
    label: 'Urgent',
    color: 'text-red-500',
    bg: 'bg-red-500/10 border-red-500/30'
  },
  {
    value: 'high',
    label: 'High',
    color: 'text-orange-500',
    bg: 'bg-orange-500/10 border-orange-500/30'
  },
  {
    value: 'medium',
    label: 'Medium',
    color: 'text-yellow-500',
    bg: 'bg-yellow-500/10 border-yellow-500/30'
  },
  {
    value: 'low',
    label: 'Low',
    color: 'text-green-500',
    bg: 'bg-green-500/10 border-green-500/30'
  }
] as const

// ─── Saveable text field ─────────────────────────────────────────────────────

function AutoSaveTextarea({
  label,
  value,
  placeholder,
  rows,
  onSave,
  icon: Icon
}: {
  label: string
  value: string
  placeholder: string
  rows?: number
  onSave: (v: string) => Promise<unknown>
  icon?: React.ElementType
}) {
  const [local, setLocal] = useState(value)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const isDirty = local !== value

  // Keep in sync if parent updates (e.g. refetch)
  useEffect(() => {
    setLocal(value)
  }, [value])

  async function handleSave() {
    if (!isDirty) return
    setSaving(true)
    try {
      await onSave(local)
      setSaved(true)
      setTimeout(() => setSaved(false), 1500)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {Icon && <Icon className="h-3.5 w-3.5" />}
        <span>{label}</span>
        {saving && <Loader2 className="h-3 w-3 animate-spin ml-auto" />}
        {saved && !saving && <Check className="h-3 w-3 text-green-500 ml-auto" />}
        {isDirty && !saving && !saved && (
          <button
            type="button"
            onClick={handleSave}
            className="ml-auto flex items-center gap-1 text-[11px] text-primary hover:text-primary/80 font-medium transition-colors"
          >
            <Check className="h-3 w-3" /> Save
          </button>
        )}
      </div>
      <textarea
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSave()
        }}
        placeholder={placeholder}
        rows={rows ?? 3}
        className="w-full resize-none rounded-lg border border-border/40 bg-muted/20 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary/50 placeholder:text-muted-foreground/50 transition-colors"
      />
    </div>
  )
}

// ─── Label input ──────────────────────────────────────────────────────────────

function LabelInput({
  labels,
  onUpdate
}: {
  labels: string[]
  onUpdate: (labels: string[]) => void
}) {
  const [input, setInput] = useState('')

  function add() {
    const v = input.trim()
    if (v && !labels.includes(v)) {
      onUpdate([...labels, v])
    }
    setInput('')
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <Tag className="h-3.5 w-3.5" />
        <span>Labels</span>
      </div>
      <div className="flex flex-wrap gap-1.5 min-h-7">
        {labels.map((l) => (
          <span
            key={l}
            className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary/80 border border-primary/20 px-2 py-0.5 text-[11px] font-medium"
          >
            {l}
            <button
              type="button"
              onClick={() => onUpdate(labels.filter((x) => x !== l))}
              className="hover:text-destructive transition-colors"
            >
              <X className="h-2.5 w-2.5" />
            </button>
          </span>
        ))}
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault()
              add()
            }
          }}
          onBlur={add}
          placeholder={labels.length ? '+ add label' : 'Type label, press Enter'}
          className="flex-1 min-w-30 bg-transparent text-[11px] placeholder:text-muted-foreground/50 focus:outline-none"
        />
      </div>
    </div>
  )
}

// ─── TaskDetailModal ──────────────────────────────────────────────────────────

export function TaskDetailModal({
  taskId,
  project,
  onClose,
  onDeleted,
  onUpdated
}: {
  taskId: string
  project: Project
  onClose: () => void
  onDeleted: (taskId: string) => void
  onUpdated: (task: Task) => void
}) {
  // Find the task from the project's column data
  const initial = project.columns.flatMap((c) => c.tasks ?? []).find((t) => t.id === taskId)

  const [task, setTask] = useState<Task | null>(initial ?? null)

  // If the task isn't in local state yet (shouldn't happen but defensive), bail
  if (!task) {
    return null
  }

  return (
    <TaskDetailModalInner
      task={task}
      project={project}
      onClose={onClose}
      onDeleted={onDeleted}
      onUpdated={(updated) => {
        setTask(updated)
        onUpdated(updated)
      }}
    />
  )
}

function TaskDetailModalInner({
  task,
  project,
  onClose,
  onDeleted,
  onUpdated
}: {
  task: Task
  project: Project
  onClose: () => void
  onDeleted: (taskId: string) => void
  onUpdated: (task: Task) => void
}) {
  const qc = useQueryClient()

  // localTask is the optimistic source of truth for rendering.
  // It is updated immediately on user interaction; the API call happens in the background.
  const [localTask, setLocalTask] = useState(task)
  const localTaskRef = useRef(localTask)
  localTaskRef.current = localTask // always in sync with latest render

  const [editingTitle, setEditingTitle] = useState(false)
  const [titleValue, setTitleValue] = useState(task.title)
  const titleRef = useRef<HTMLInputElement>(null)

  // Sync localTask when the parent pushes a genuine external update (e.g. background refetch)
  useEffect(() => {
    setLocalTask(task)
  }, [task])

  // Close on Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // Focus title input and reset titleValue to latest when entering edit mode
  useEffect(() => {
    if (editingTitle) {
      setTitleValue(localTaskRef.current.title)
      titleRef.current?.focus()
    }
  }, [editingTitle])

  const updateMutation = useMutation({
    mutationFn: (data: Parameters<typeof tasksApi.updateTask>[2]) =>
      tasksApi.updateTask(project.id, localTaskRef.current.id, data),
    onMutate: (data) => {
      // Skip optimistic update for long text fields so user edits are preserved on failure
      if ('description' in (data as object) || 'notes' in (data as object)) return undefined
      const previous = localTaskRef.current
      const optimistic = { ...previous, ...(data as object) } as Task
      setLocalTask(optimistic)
      onUpdated(optimistic)
      return { previous }
    },
    onError: (_err, _data, context) => {
      if (context?.previous) {
        setLocalTask(context.previous)
        onUpdated(context.previous)
      }
    },
    onSuccess: (updated) => {
      setLocalTask(updated)
      onUpdated(updated)
      qc.invalidateQueries({ queryKey: ['project', project.id] })
      qc.invalidateQueries({ queryKey: ['eisenhower'] })
      qc.invalidateQueries({ queryKey: ['my-day'] })
      qc.invalidateQueries({ queryKey: ['my-day-suggestions'] })
      qc.invalidateQueries({ queryKey: ['inbox-tasks'] })
    }
  })

  const moveMutation = useMutation({
    mutationFn: (columnId: string) =>
      tasksApi.moveTask(project.id, localTaskRef.current.id, { columnId, position: 9999 }),
    onMutate: (columnId) => {
      const previous = localTaskRef.current
      const optimistic = { ...previous, columnId } as Task
      setLocalTask(optimistic)
      onUpdated(optimistic)
      return { previous }
    },
    onError: (_err, _data, context) => {
      if (context?.previous) {
        setLocalTask(context.previous)
        onUpdated(context.previous)
      }
    },
    onSuccess: (updated) => {
      const updatedTask = updated as Task
      setLocalTask(updatedTask)
      onUpdated(updatedTask)
      qc.invalidateQueries({ queryKey: ['project', project.id] })
      qc.invalidateQueries({ queryKey: ['eisenhower'] })
    }
  })

  const deleteMutation = useMutation({
    mutationFn: () => tasksApi.deleteTask(project.id, localTaskRef.current.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project', project.id] })
      qc.invalidateQueries({ queryKey: ['eisenhower'] })
      qc.invalidateQueries({ queryKey: ['my-day'] })
      qc.invalidateQueries({ queryKey: ['my-day-suggestions'] })
      qc.invalidateQueries({ queryKey: ['inbox-tasks'] })
      onDeleted(localTaskRef.current.id)
      onClose()
    }
  })

  // Field updaters
  const update = useCallback(
    (data: Parameters<typeof tasksApi.updateTask>[2]) => updateMutation.mutateAsync(data),
    [updateMutation]
  )

  function saveTitle() {
    const v = titleValue.trim()
    if (v && v !== localTaskRef.current.title) {
      update({ title: v })
    }
    setEditingTitle(false)
  }

  const col = project.columns.find((c) => c.id === localTask.columnId)
  const priority =
    PRIORITY_OPTIONS.find((p) => p.value === localTask.priority) ?? PRIORITY_OPTIONS[2]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* backdrop */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close modal"
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
      />
      <div className="relative z-10 w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-border/50 bg-background/98 shadow-2xl overflow-hidden">
        {/* ── Header ── */}
        <div className="flex items-start gap-3 px-6 pt-5 pb-3 border-b border-border/30 shrink-0">
          <div className="flex-1 min-w-0">
            {/* Project breadcrumb */}
            <p className="text-[11px] text-muted-foreground mb-1.5 flex items-center gap-1">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ background: project.color }}
              />
              {project.name}
            </p>

            {/* Title */}
            {editingTitle ? (
              <input
                ref={titleRef}
                value={titleValue}
                onChange={(e) => setTitleValue(e.target.value)}
                onBlur={saveTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveTitle()
                  if (e.key === 'Escape') {
                    setEditingTitle(false)
                    setTitleValue(localTask.title)
                  }
                }}
                className="w-full text-xl font-semibold bg-transparent border-b border-primary/40 focus:outline-none pb-0.5"
              />
            ) : (
              <button
                type="button"
                onClick={() => setEditingTitle(true)}
                className="text-left w-full text-xl font-semibold hover:text-primary/90 transition-colors"
              >
                {localTask.title}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="shrink-0 mt-1 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* ── Scrollable body ── */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* ── Properties grid ── */}
          <div className="grid grid-cols-2 gap-4">
            {/* Status (column) */}
            <div className="space-y-1.5">
              <label htmlFor="task-status" className="text-xs font-medium text-muted-foreground">
                Status
              </label>
              <select
                id="task-status"
                value={localTask.columnId}
                onChange={(e) => moveMutation.mutate(e.target.value)}
                disabled={moveMutation.isPending}
                className="w-full rounded-lg border border-border/40 bg-muted/20 px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary/50 disabled:opacity-60"
              >
                {project.columns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Priority */}
            <div className="space-y-1.5">
              <label
                htmlFor="task-priority"
                className="text-xs font-medium text-muted-foreground flex items-center gap-1"
              >
                <Flag className="h-3 w-3" /> Priority
              </label>
              <select
                id="task-priority"
                value={localTask.priority}
                onChange={(e) => update({ priority: e.target.value })}
                className="w-full rounded-lg border border-border/40 bg-muted/20 px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary/50"
              >
                {PRIORITY_OPTIONS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Due date */}
            <div className="space-y-1.5">
              <label
                htmlFor="task-due-date"
                className="text-xs font-medium text-muted-foreground flex items-center gap-1"
              >
                <CalendarDays className="h-3 w-3" /> Due date
              </label>
              <input
                id="task-due-date"
                type="date"
                value={localTask.dueDate ? localTask.dueDate.slice(0, 10) : ''}
                onChange={(e) => update({ dueDate: e.target.value ? e.target.value : null })}
                className="w-full rounded-lg border border-border/40 bg-muted/20 px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-primary/50"
              />
            </div>

            {/* Status pill display */}
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">Current status</p>
              <div className="flex items-center h-8.5">
                <span
                  className="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium"
                  style={{
                    background: col?.color ? `${col.color}22` : '#94a3b822',
                    color: col?.color ?? '#94a3b8',
                    border: `1px solid ${col?.color ? `${col.color}44` : '#94a3b844'}`
                  }}
                >
                  {col?.name ?? 'Unknown'}
                </span>
                <span
                  className={cn(
                    'ml-2 inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium border',
                    priority.bg,
                    priority.color
                  )}
                >
                  <Flag className="h-3 w-3" />
                  {priority.label}
                </span>
              </div>
            </div>
          </div>

          {/* Labels */}
          <LabelInput labels={localTask.labels} onUpdate={(labels) => update({ labels })} />

          {/* Eisenhower Matrix flags */}
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              Priority Matrix
            </p>
            <div className="flex gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => update({ isUrgent: !localTask.isUrgent })}
                className={cn(
                  'flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                  localTask.isUrgent
                    ? 'border-red-500/50 bg-red-500/10 text-red-500'
                    : 'border-border/40 text-muted-foreground hover:border-border/70'
                )}
              >
                <AlertCircle className="h-3 w-3" />
                Urgent
              </button>
              <button
                type="button"
                onClick={() => update({ isImportant: !localTask.isImportant })}
                className={cn(
                  'flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                  localTask.isImportant
                    ? 'border-blue-500/50 bg-blue-500/10 text-blue-500'
                    : 'border-border/40 text-muted-foreground hover:border-border/70'
                )}
              >
                <Star className="h-3 w-3" />
                Important
              </button>
              <button
                type="button"
                onClick={() =>
                  update({
                    myDayDate: localTask.myDayDate ? null : new Date().toISOString()
                  })
                }
                className={cn(
                  'flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                  localTask.myDayDate
                    ? 'border-amber-500/50 bg-amber-500/10 text-amber-500'
                    : 'border-border/40 text-muted-foreground hover:border-border/70'
                )}
              >
                <Sun className="h-3 w-3" />
                My Day
              </button>
            </div>
          </div>

          {/* Recurrence */}
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground">Recurrence</p>
            <RecurrencePicker
              value={localTask.recurrenceRule ?? null}
              onChange={(rule) =>
                update({
                  recurrenceRule: rule,
                  isRecurring: !!rule
                })
              }
            />
          </div>

          {/* Description */}
          <AutoSaveTextarea
            label="Description"
            value={localTask.description ?? ''}
            placeholder="Add a short description…"
            rows={3}
            icon={AlignLeft}
            onSave={(description) => update({ description })}
          />

          {/* Notes */}
          <AutoSaveTextarea
            label="Notes"
            value={localTask.notes ?? ''}
            placeholder="Add detailed notes, implementation details, links, or any context…"
            rows={7}
            icon={FileText}
            onSave={(notes) => update({ notes })}
          />

          {/* Metadata footer */}
          <div className="flex items-center justify-between pt-2 border-t border-border/20">
            <div className="text-[11px] text-muted-foreground/70 space-y-0.5">
              <p>
                Created{' '}
                {new Date(localTask.createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric'
                })}
              </p>
              <p>
                Updated{' '}
                {new Date(localTask.updatedAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </p>
            </div>

            <button
              type="button"
              onClick={() => deleteMutation.mutate()}
              disabled={deleteMutation.isPending}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-destructive hover:bg-destructive/10 border border-destructive/20 hover:border-destructive/40 transition-colors disabled:opacity-50"
            >
              {deleteMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              Delete task
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
