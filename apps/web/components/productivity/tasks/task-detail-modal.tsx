'use client'

import { type Project, type Task, tasksApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@repo/ui/components/dialog'
import { Input } from '@repo/ui/components/input'
import { Label } from '@repo/ui/components/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@repo/ui/components/select'
import { Textarea } from '@repo/ui/components/textarea'
import { Toggle } from '@repo/ui/components/toggle'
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
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import { RecurrencePicker } from '@/components/productivity/todo/recurrence-picker'
import { ConfirmDialog } from './confirm-dialog'
import { PRIORITIES, priorityMeta } from './priority'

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
  const id = useId()
  const [local, setLocal] = useState(value)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const isDirty = local !== value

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
    } catch {
      // the mutation already reported the failure; keep the user's text
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-1.5">
      <div className="flex min-h-6 items-center gap-1.5">
        <Label htmlFor={id} className="flex items-center gap-1.5 text-xs text-muted-foreground">
          {Icon && <Icon className="size-3.5" aria-hidden />}
          {label}
        </Label>
        {saving && (
          <Loader2
            className="ml-auto size-3.5 animate-spin text-muted-foreground"
            aria-label="Saving"
          />
        )}
        {saved && !saving && (
          <span className="ml-auto flex items-center gap-1 text-xs text-success">
            <Check className="size-3.5" aria-hidden />
            Saved
          </span>
        )}
        {isDirty && !saving && !saved && (
          <Button type="button" variant="ghost" size="xs" onClick={handleSave} className="ml-auto">
            <Check />
            Save
          </Button>
        )}
      </div>
      <Textarea
        id={id}
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSave()
        }}
        placeholder={placeholder}
        rows={rows ?? 3}
        className="resize-none"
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
  const id = useId()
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
      <Label htmlFor={id} className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Tag className="size-3.5" aria-hidden />
        Labels
      </Label>
      <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border border-input bg-card px-2 py-1.5">
        {labels.map((l) => (
          <span
            key={l}
            className="inline-flex items-center gap-1 rounded-md bg-muted py-0.5 pr-0.5 pl-2 text-xs font-medium"
          >
            {l}
            <button
              type="button"
              aria-label={`Remove label ${l}`}
              onClick={() => onUpdate(labels.filter((x) => x !== l))}
              className="flex size-4 items-center justify-center rounded-sm text-muted-foreground outline-none hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault()
              add()
            }
          }}
          onBlur={add}
          placeholder={labels.length ? 'Add label' : 'Type a label, press Enter'}
          className="min-w-30 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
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
  const initial = project.columns.flatMap((c) => c.tasks ?? []).find((t) => t.id === taskId)

  const [task, setTask] = useState<Task | null>(initial ?? null)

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
  const fieldId = useId()

  // localTask is the optimistic source of truth for rendering.
  const [localTask, setLocalTask] = useState(task)
  const localTaskRef = useRef(localTask)
  localTaskRef.current = localTask

  const [editingTitle, setEditingTitle] = useState(false)
  const [titleValue, setTitleValue] = useState(task.title)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const titleRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setLocalTask(task)
  }, [task])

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
      // Long text fields aren't optimistic so the user's edits survive a failure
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
      toast.error("Couldn't save the change")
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
      toast.error("Couldn't move the task")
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
    },
    onError: () => toast.error("Couldn't delete the task")
  })

  const update = useCallback(
    (data: Parameters<typeof tasksApi.updateTask>[2]) => updateMutation.mutate(data),
    [updateMutation]
  )
  const updateAsync = useCallback(
    (data: Parameters<typeof tasksApi.updateTask>[2]) => updateMutation.mutateAsync(data),
    [updateMutation]
  )

  function cancelTitle() {
    setEditingTitle(false)
    setTitleValue(localTaskRef.current.title)
  }

  function saveTitle() {
    const v = titleValue.trim()
    if (v && v !== localTaskRef.current.title) {
      update({ title: v })
    }
    setEditingTitle(false)
  }

  const flags = [
    {
      key: 'urgent',
      label: 'Urgent',
      Icon: AlertCircle,
      pressed: localTask.isUrgent,
      toggle: () => update({ isUrgent: !localTask.isUrgent })
    },
    {
      key: 'important',
      label: 'Important',
      Icon: Star,
      pressed: localTask.isImportant,
      toggle: () => update({ isImportant: !localTask.isImportant })
    },
    {
      key: 'my-day',
      label: 'My Day',
      Icon: Sun,
      pressed: !!localTask.myDayDate,
      toggle: () => update({ myDayDate: localTask.myDayDate ? null : new Date().toISOString() })
    }
  ]

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogContent
        className="flex max-h-[90dvh] flex-col gap-0 p-0 sm:max-h-[85dvh] sm:max-w-2xl"
        onEscapeKeyDown={(e) => {
          // Esc while renaming cancels the rename instead of closing the task
          if (editingTitle) {
            e.preventDefault()
            cancelTitle()
          }
        }}
      >
        <div className="shrink-0 border-b px-6 pt-5 pb-4 pr-12">
          <p className="mb-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <span
              className="inline-block size-2 rounded-full"
              style={{ background: project.color }}
              aria-hidden
            />
            {project.name}
          </p>

          {editingTitle ? (
            <Input
              ref={titleRef}
              aria-label="Task title"
              value={titleValue}
              onChange={(e) => setTitleValue(e.target.value)}
              onBlur={saveTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') saveTitle()
              }}
              className="h-9 text-lg font-semibold md:text-lg"
            />
          ) : (
            <DialogTitle asChild>
              <h2>
                <button
                  type="button"
                  onClick={() => setEditingTitle(true)}
                  title="Rename task"
                  className="w-full rounded-sm text-left text-lg font-semibold tracking-tight outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {localTask.title}
                </button>
              </h2>
            </DialogTitle>
          )}
          {editingTitle && <DialogTitle className="sr-only">{localTask.title}</DialogTitle>}
          <DialogDescription className="sr-only">Task details in {project.name}</DialogDescription>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor={`${fieldId}-status`} className="text-xs text-muted-foreground">
                Status
              </Label>
              <Select
                value={localTask.columnId}
                onValueChange={(v) => moveMutation.mutate(v)}
                disabled={moveMutation.isPending}
              >
                <SelectTrigger id={`${fieldId}-status`} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {project.columns.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      <span
                        className="size-2 rounded-full"
                        style={{ background: c.color ?? 'var(--muted-foreground)' }}
                        aria-hidden
                      />
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor={`${fieldId}-priority`}
                className="flex items-center gap-1 text-xs text-muted-foreground"
              >
                <Flag className="size-3" aria-hidden /> Priority
              </Label>
              <Select value={localTask.priority} onValueChange={(v) => update({ priority: v })}>
                <SelectTrigger id={`${fieldId}-priority`} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((p) => (
                    <SelectItem key={p} value={p}>
                      <Flag
                        className="size-3.5"
                        style={{ color: priorityMeta(p).color }}
                        aria-hidden
                      />
                      {priorityMeta(p).label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor={`${fieldId}-due`}
                className="flex items-center gap-1 text-xs text-muted-foreground"
              >
                <CalendarDays className="size-3" aria-hidden /> Due date
              </Label>
              <Input
                id={`${fieldId}-due`}
                type="date"
                value={localTask.dueDate ? localTask.dueDate.slice(0, 10) : ''}
                onChange={(e) => update({ dueDate: e.target.value ? e.target.value : null })}
              />
            </div>
          </div>

          <LabelInput labels={localTask.labels} onUpdate={(labels) => update({ labels })} />

          <fieldset className="space-y-1.5">
            <legend className="mb-1.5 text-xs font-medium text-muted-foreground">
              Priority matrix
            </legend>
            <div className="flex flex-wrap gap-2">
              {flags.map(({ key, label, Icon, pressed, toggle }) => (
                <Toggle
                  key={key}
                  variant="outline"
                  size="sm"
                  pressed={pressed}
                  onPressedChange={toggle}
                  className="px-2.5 text-xs data-[state=on]:text-primary"
                >
                  <Icon className="size-3.5" aria-hidden />
                  {label}
                </Toggle>
              ))}
            </div>
          </fieldset>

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

          <AutoSaveTextarea
            label="Description"
            value={localTask.description ?? ''}
            placeholder="Add a short description"
            rows={3}
            icon={AlignLeft}
            onSave={(description) => updateAsync({ description })}
          />

          <AutoSaveTextarea
            label="Notes"
            value={localTask.notes ?? ''}
            placeholder="Details, links or any context"
            rows={7}
            icon={FileText}
            onSave={(notes) => updateAsync({ notes })}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <div className="space-y-0.5 text-xs text-muted-foreground">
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

            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmDelete(true)}
              disabled={deleteMutation.isPending}
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              {deleteMutation.isPending ? <Loader2 className="animate-spin" /> : <Trash2 />}
              Delete task
            </Button>
          </div>
        </div>

        <ConfirmDialog
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title="Delete this task?"
          description={`"${localTask.title}" will be deleted. This can't be undone.`}
          confirmLabel="Delete task"
          onConfirm={() => deleteMutation.mutate()}
        />
      </DialogContent>
    </Dialog>
  )
}
