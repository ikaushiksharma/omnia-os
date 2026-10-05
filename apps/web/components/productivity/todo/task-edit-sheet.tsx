'use client'

import { type Task, tasksApi, type UpdateTaskInput } from '@repo/api-client'
import { Input } from '@repo/ui/components/input'
import { Label } from '@repo/ui/components/label'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from '@repo/ui/components/sheet'
import { Textarea } from '@repo/ui/components/textarea'
import { ToggleGroup, ToggleGroupItem } from '@repo/ui/components/toggle-group'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Check, Loader2, X } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { toast } from 'sonner'
import { PRIORITY_ORDER, priorityColor, priorityLabel } from './priority'

function SaveIndicator({ saving, saved }: { saving: boolean; saved: boolean }) {
  if (saving) return <Loader2 className="ml-auto size-3 animate-spin text-muted-foreground" />
  if (saved) return <Check className="ml-auto size-3 text-success" aria-label="Saved" />
  return null
}

// ── Auto-save textarea ────────────────────────────────────────────────────────

function AutoSaveTextarea({
  label,
  value,
  placeholder,
  rows,
  onSave
}: {
  label: string
  value: string
  placeholder: string
  rows?: number
  onSave: (v: string) => Promise<unknown>
}) {
  const id = useId()
  const [local, setLocal] = useState(value)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    setLocal(value)
  }, [value])

  async function handleBlur() {
    if (local === value) return
    setSaving(true)
    try {
      await onSave(local)
      setSaved(true)
      setTimeout(() => setSaved(false), 1500)
    } catch {
      // The mutation's onError already reported it.
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5">
        <Label htmlFor={id} className="text-xs text-muted-foreground">
          {label}
        </Label>
        <SaveIndicator saving={saving} saved={saved} />
      </div>
      <Textarea
        id={id}
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        onBlur={handleBlur}
        placeholder={placeholder}
        rows={rows ?? 3}
        className="resize-none"
      />
    </div>
  )
}

// ── Label input ───────────────────────────────────────────────────────────────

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
    <div className="space-y-2">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        Labels
      </Label>
      <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border border-input bg-card px-2 py-1.5 focus-within:border-ring">
        {labels.map((l) => (
          <span
            key={l}
            className="inline-flex items-center gap-1 rounded-md bg-muted py-0.5 pr-0.5 pl-2 text-xs font-medium text-foreground"
          >
            {l}
            <button
              type="button"
              aria-label={`Remove label ${l}`}
              onClick={() => onUpdate(labels.filter((x) => x !== l))}
              className="inline-flex size-5 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-card hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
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
          className="min-w-[120px] flex-1 bg-transparent px-1 text-sm placeholder:text-muted-foreground focus:outline-none"
        />
      </div>
    </div>
  )
}

// ── Body (mounted only while the sheet is open, so state starts fresh) ──────

function TaskEditBody({
  task: initialTask,
  onUpdated
}: {
  task: Task
  onUpdated?: (task: Task) => void
}) {
  const qc = useQueryClient()
  const titleId = useId()
  const dueId = useId()
  const [task, setTask] = useState(initialTask)
  const [titleValue, setTitleValue] = useState(initialTask.title)
  const [titleSaving, setTitleSaving] = useState(false)
  const [titleSaved, setTitleSaved] = useState(false)

  const updateMutation = useMutation({
    mutationFn: (data: UpdateTaskInput) => tasksApi.updateTask(task.projectId, task.id, data),
    onSuccess: (updated) => {
      setTask(updated)
      onUpdated?.(updated)
      qc.invalidateQueries({ queryKey: ['my-day'] })
      qc.invalidateQueries({ queryKey: ['inbox-tasks'] })
      qc.invalidateQueries({ queryKey: ['eisenhower'] })
      qc.invalidateQueries({ queryKey: ['calendar-tasks'] })
      qc.invalidateQueries({ queryKey: ['project', task.projectId] })
    },
    onError: () => toast.error("Couldn't save the task. Try again.")
  })

  async function saveTitle() {
    const v = titleValue.trim()
    if (!v) {
      setTitleValue(task.title)
      return
    }
    if (v === task.title) return
    setTitleSaving(true)
    try {
      await updateMutation.mutateAsync({ title: v })
      setTitleSaved(true)
      setTimeout(() => setTitleSaved(false), 1500)
    } catch {
      setTitleValue(task.title)
    } finally {
      setTitleSaving(false)
    }
  }

  const update = (data: UpdateTaskInput) => updateMutation.mutate(data)

  return (
    <div className="flex-1 space-y-5 overflow-y-auto px-4 pt-4 pb-6">
      <div className="space-y-2">
        <div className="flex items-center gap-1.5">
          <Label htmlFor={titleId} className="text-xs text-muted-foreground">
            Title
          </Label>
          <SaveIndicator saving={titleSaving} saved={titleSaved} />
        </div>
        <Input
          id={titleId}
          value={titleValue}
          onChange={(e) => setTitleValue(e.target.value)}
          onBlur={saveTitle}
          onKeyDown={(e) => {
            if (e.key === 'Enter') saveTitle()
          }}
          className="font-medium"
        />
      </div>

      <div className="space-y-2">
        <p id={`${titleId}-priority`} className="text-xs font-medium text-muted-foreground">
          Priority
        </p>
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={task.priority}
          onValueChange={(v) => {
            if (v && v !== task.priority) update({ priority: v })
          }}
          aria-labelledby={`${titleId}-priority`}
          className="grid w-full grid-cols-4"
        >
          {PRIORITY_ORDER.map((p) => (
            <ToggleGroupItem key={p} value={p} className="gap-1.5 text-xs">
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: priorityColor(p) }}
                aria-hidden
              />
              {priorityLabel(p)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <div className="space-y-2">
        <Label htmlFor={dueId} className="text-xs text-muted-foreground">
          Due date
        </Label>
        <Input
          id={dueId}
          type="date"
          value={task.dueDate ? task.dueDate.slice(0, 10) : ''}
          onChange={(e) => update({ dueDate: e.target.value || null })}
          className="w-full sm:w-48"
        />
      </div>

      <LabelInput labels={task.labels} onUpdate={(labels) => update({ labels })} />

      <AutoSaveTextarea
        label="Description"
        value={task.description ?? ''}
        placeholder="Add a description"
        rows={3}
        onSave={(v) => updateMutation.mutateAsync({ description: v })}
      />

      <AutoSaveTextarea
        label="Notes"
        value={task.notes ?? ''}
        placeholder="Add notes"
        rows={4}
        onSave={(v) => updateMutation.mutateAsync({ notes: v || null })}
      />
    </div>
  )
}

// ── TaskEditSheet ─────────────────────────────────────────────────────────────

export function TaskEditSheet({
  task,
  open,
  onOpenChange,
  onUpdated
}: {
  task: Task
  open: boolean
  onOpenChange: (open: boolean) => void
  onUpdated?: (task: Task) => void
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 sm:max-w-md">
        <SheetHeader className="border-b pr-12">
          <SheetTitle>Edit task</SheetTitle>
          <SheetDescription>Changes save automatically.</SheetDescription>
        </SheetHeader>
        <TaskEditBody task={task} onUpdated={onUpdated} />
      </SheetContent>
    </Sheet>
  )
}
