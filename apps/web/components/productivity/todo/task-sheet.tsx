'use client'

import type { Task, UpdateTaskInput } from '@repo/api-client'
import { dueDay } from '@repo/core'
import { Button } from '@repo/ui/components/button'
import { Input } from '@repo/ui/components/input'
import { Label } from '@repo/ui/components/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@repo/ui/components/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from '@repo/ui/components/sheet'
import { Toggle } from '@repo/ui/components/toggle'
import { AlertCircle, CheckCircle2, Flag, RotateCcw, Star, Sun, Trash2 } from 'lucide-react'
import { type ReactNode, useId, useRef, useState } from 'react'
import { ConfirmDialog } from '@/components/productivity/tasks/confirm-dialog'
import { useToday } from '@/lib/hooks/use-today'
import { PRIORITIES, priorityMeta } from './priority'
import { RecurrencePicker } from './recurrence-picker'
import { DraftTextarea, LabelInput, SubtaskList, useDraft } from './task-fields'
import { plannedDay } from './task-views'
import {
  useCompleteTasks,
  useDeleteTasks,
  useMoveToColumn,
  useProjects,
  useSaveTasks
} from './use-tasks'

function Field({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return (
    <div className="min-w-0 space-y-2">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  )
}

function Dot({ color }: { color: string | null }) {
  return (
    <span
      className="size-2 shrink-0 rounded-full"
      style={{ background: color ?? 'var(--muted-foreground)' }}
      aria-hidden
    />
  )
}

function ProjectFields({ task }: { task: Task }) {
  const id = useId()
  const { data: projects = [] } = useProjects()
  const save = useSaveTasks()
  const move = useMoveToColumn()
  // The inbox is not in the list, so a task without a match is a personal one.
  const project = projects.find((p) => p.id === task.projectId)

  return (
    <>
      <Field label="Project" id={`${id}-project`}>
        <Select
          value={task.projectId}
          onValueChange={(projectId) => save.mutate({ tasks: [task], data: { projectId } })}
        >
          <SelectTrigger id={`${id}-project`} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {!project && <SelectItem value={task.projectId}>Personal</SelectItem>}
            {projects.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                <Dot color={p.color} />
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      {project && (
        <Field label="Status" id={`${id}-status`}>
          <Select
            value={task.columnId}
            onValueChange={(columnId) => move.mutate({ task, columnId })}
          >
            <SelectTrigger id={`${id}-status`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {project.columns.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  <Dot color={c.color} />
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      )}
    </>
  )
}

function TaskEditor({ task, onDelete }: { task: Task; onDelete: () => void }) {
  const id = useId()
  const today = useToday()
  const save = useSaveTasks()
  const complete = useCompleteTasks()
  const update = (data: UpdateTaskInput) => save.mutate({ tasks: [task], data })

  const title = useDraft(task.title, (value) => {
    if (value.trim()) update({ title: value.trim() })
  })
  const inMyDay = plannedDay(task) === today

  return (
    <div className="flex-1 space-y-5 overflow-y-auto px-4 pt-4 pb-6">
      <Input
        aria-label="Task title"
        value={title.draft}
        onChange={(e) => title.setDraft(e.target.value)}
        onBlur={title.commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
        className="h-11 text-base font-semibold md:text-base"
      />

      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={task.completedAt ? 'outline' : 'default'}
          onClick={() => (task.completedAt ? update({ completedAt: null }) : complete([task]))}
        >
          {task.completedAt ? <RotateCcw /> : <CheckCircle2 />}
          {task.completedAt ? 'Reopen' : 'Complete'}
        </Button>
        <Toggle
          variant="outline"
          size="sm"
          className="px-2.5"
          pressed={inMyDay}
          onPressedChange={(on) => update({ myDayDate: on ? new Date().toISOString() : null })}
        >
          <Sun aria-hidden />
          My Day
        </Toggle>
        <Toggle
          variant="outline"
          size="sm"
          className="px-2.5"
          pressed={task.isUrgent}
          onPressedChange={(isUrgent) => update({ isUrgent })}
        >
          <AlertCircle aria-hidden />
          Urgent
        </Toggle>
        <Toggle
          variant="outline"
          size="sm"
          className="px-2.5"
          pressed={task.isImportant}
          onPressedChange={(isImportant) => update({ isImportant })}
        >
          <Star aria-hidden />
          Important
        </Toggle>
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-4">
        <ProjectFields task={task} />
        <Field label="Priority" id={`${id}-priority`}>
          <Select
            value={task.priority}
            onValueChange={(priority) => update({ priority: priority as Task['priority'] })}
          >
            <SelectTrigger id={`${id}-priority`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRIORITIES.map((p) => (
                <SelectItem key={p} value={p}>
                  <Flag style={{ color: priorityMeta(p).color }} aria-hidden />
                  {priorityMeta(p).label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Due date" id={`${id}-due`}>
          <Input
            id={`${id}-due`}
            type="date"
            value={task.dueDate ? dueDay(task.dueDate) : ''}
            onChange={(e) => update({ dueDate: e.target.value || null })}
          />
        </Field>
        {task.dueDate && (
          <Field label="Time" id={`${id}-time`}>
            <Input
              id={`${id}-time`}
              type="time"
              value={task.dueTime ?? ''}
              onChange={(e) => update({ dueTime: e.target.value || null })}
            />
          </Field>
        )}
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium text-muted-foreground">Repeat</p>
        <RecurrencePicker
          value={task.recurrenceRule}
          onChange={(rule) => update({ recurrenceRule: rule, isRecurring: !!rule })}
        />
      </div>

      <SubtaskList subtasks={task.subtasks} onUpdate={(subtasks) => update({ subtasks })} />
      <LabelInput labels={task.labels} onUpdate={(labels) => update({ labels })} />
      <DraftTextarea
        label="Description"
        value={task.description ?? ''}
        placeholder="What needs doing"
        rows={3}
        onSave={(description) => update({ description })}
      />
      <DraftTextarea
        label="Notes"
        value={task.notes ?? ''}
        placeholder="Links, details, anything useful"
        rows={4}
        onSave={(notes) => update({ notes: notes || null })}
      />

      <div className="flex items-center justify-between gap-3 border-t pt-4">
        <p className="text-xs text-muted-foreground">
          Added{' '}
          {new Date(task.createdAt).toLocaleDateString(undefined, {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
          })}
        </p>
        <Button
          variant="ghost"
          size="sm"
          onClick={onDelete}
          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 />
          Delete
        </Button>
      </div>
    </div>
  )
}

/** The one place a task is edited, whichever page it was opened from. Open while `task` is set. */
export function TaskSheet({
  task,
  onClose
}: {
  task: Task | null | undefined
  onClose: () => void
}) {
  const [confirming, setConfirming] = useState(false)
  const remove = useDeleteTasks()
  // Keeps the content in place while the sheet slides out.
  const shown = useRef(task)
  if (task) shown.current = task
  const current = shown.current

  return (
    <Sheet open={!!task} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full gap-0 sm:max-w-lg">
        <SheetHeader className="border-b pr-12">
          <SheetTitle>Task</SheetTitle>
          <SheetDescription>Changes save as you make them.</SheetDescription>
        </SheetHeader>
        {current && (
          <>
            <TaskEditor key={current.id} task={current} onDelete={() => setConfirming(true)} />
            <ConfirmDialog
              open={confirming}
              onOpenChange={setConfirming}
              title="Delete this task?"
              description={`"${current.title}" will be deleted. This can't be undone.`}
              confirmLabel="Delete task"
              onConfirm={() => {
                remove.mutate([current])
                onClose()
              }}
            />
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
