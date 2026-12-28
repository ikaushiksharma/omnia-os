'use client'

import type { TaskWithProject } from '@repo/api-client'
import { type DayKey, dueDay, isOverdue } from '@repo/core'
import { Button } from '@repo/ui/components/button'
import { CheckTick } from '@repo/ui/components/check-tick'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@repo/ui/components/dropdown-menu'
import { cn } from '@repo/ui/lib/utils'
import {
  AlertCircle,
  CalendarDays,
  CheckSquare,
  ListChecks,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  Sun,
  SunDim,
  Timer,
  Trash2
} from 'lucide-react'
import { type CSSProperties, memo, type ReactNode, useState } from 'react'
import { useFocus } from '@/components/productivity/focus/focus-provider'
import { ConfirmDialog } from '@/components/productivity/tasks/confirm-dialog'
import { canAnimate } from '@/lib/motion'
import { PriorityBadge, priorityMeta } from './priority'
import { useTaskList } from './task-list-context'
import { dayLabel, plannedDay, timeLabel } from './task-views'
import { isUnsaved, useCompleteTasks, useDeleteTasks, useSaveTasks } from './use-tasks'

/** Long enough to see the tick draw, short enough not to wait for it. */
const TICK_MS = 260

const META = 'inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground'

export function DueBadge({ task, today }: { task: TaskWithProject; today: DayKey }) {
  if (!task.dueDate) return null
  const overdue = isOverdue(task, today)
  const Icon = overdue ? AlertCircle : CalendarDays
  return (
    <span className={cn(META, 'tabular-nums', overdue && 'font-medium text-destructive')}>
      <Icon className="size-3" aria-hidden />
      {overdue && 'Overdue · '}
      {dayLabel(dueDay(task.dueDate), today)}
      {task.dueTime && `, ${timeLabel(task.dueTime)}`}
    </span>
  )
}

function RowDetails({ task, today }: { task: TaskWithProject; today: DayKey }) {
  const done = task.subtasks.filter((s) => s.done).length
  return (
    <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
      <DueBadge task={task} today={today} />
      <span className={cn(META, 'min-w-0 shrink gap-1.5')}>
        <span
          className="size-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: task.project.color }}
          aria-hidden
        />
        <span className="truncate">{task.project.name}</span>
      </span>
      {/* Medium is the default, so showing it would only add noise. */}
      {task.priority !== 'medium' && <PriorityBadge priority={task.priority} />}
      {task.subtasks.length > 0 && (
        <span className={cn(META, 'tabular-nums')}>
          <ListChecks className="size-3" aria-hidden />
          {done}/{task.subtasks.length}
          <span className="sr-only">subtasks done</span>
        </span>
      )}
      {task.isRecurring && (
        <span className={META}>
          <RotateCcw className="size-3" aria-hidden />
          Repeats
        </span>
      )}
      {task.labels.map((label) => (
        <span
          key={label}
          className="rounded bg-muted px-1.5 py-px text-xs font-medium text-muted-foreground"
        >
          {label}
        </span>
      ))}
    </div>
  )
}

/** One open task. Click the title to edit it; Cmd or Ctrl click selects it. */
export const TaskRow = memo(function TaskRow({
  task,
  today,
  handle,
  flat = false
}: {
  task: TaskWithProject
  today: DayKey
  /** Drag handle, in lists that can be reordered. */
  handle?: ReactNode
  /** No box of its own, for rows that already sit in a card. */
  flat?: boolean
}) {
  const [confirming, setConfirming] = useState(false)
  const [ticked, setTicked] = useState(false)
  const { selected, toggleSelected, openTask } = useTaskList()
  const { start } = useFocus()
  const complete = useCompleteTasks()
  const save = useSaveTasks()
  const remove = useDeleteTasks()

  const selecting = selected.size > 0
  const isSelected = selected.has(task.id)
  const inMyDay = plannedDay(task) === today
  const unsaved = isUnsaved(task)
  // The tick answers at once; the row leaves when it has been seen.
  function finish() {
    if (!canAnimate()) return complete([task])
    setTicked(true)
    setTimeout(() => complete([task]), TICK_MS)
  }
  const togglePlan = () =>
    save.mutate({
      tasks: [task],
      data: { myDayDate: inMyDay ? null : new Date().toISOString() }
    })

  return (
    <div
      className={cn(
        'group flex items-center gap-2 rounded-xl border py-2 pr-2 pl-3 transition-[border-color,background-color] duration-150',
        flat ? 'border-transparent hover:bg-muted/60' : 'bg-card hover:border-input',
        isSelected && 'border-primary/60 bg-primary/5 hover:border-primary/60'
      )}
    >
      {handle}
      <button
        type="button"
        aria-pressed={selecting ? isSelected : undefined}
        disabled={unsaved || ticked}
        onClick={() => (selecting ? toggleSelected(task.id) : finish())}
        aria-label={`${selecting ? 'Select' : 'Complete'} ${task.title}`}
        className="group/check -my-1 -ml-1.5 flex size-8 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <span
          data-done={isSelected || ticked}
          className={cn(
            'ui-check flex size-[18px] items-center justify-center border-[1.5px] transition-colors group-hover/check:bg-muted',
            selecting ? 'rounded-[5px]' : 'rounded-full'
          )}
          style={
            {
              '--check-color': isSelected ? 'var(--primary)' : 'var(--viz-good)',
              borderColor: isSelected
                ? 'var(--primary)'
                : ticked
                  ? 'var(--viz-good)'
                  : priorityMeta(task.priority).color
            } as CSSProperties
          }
        >
          <CheckTick
            className={cn(
              'size-3',
              isSelected
                ? 'text-primary-foreground'
                : ticked
                  ? 'text-white'
                  : 'opacity-0 transition-opacity group-hover/check:opacity-60'
            )}
          />
        </span>
      </button>

      <button
        type="button"
        disabled={unsaved}
        onClick={(e) =>
          selecting || e.metaKey || e.ctrlKey ? toggleSelected(task.id) : openTask(task.id)
        }
        className="min-w-0 flex-1 rounded text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <span
          className={cn(
            'line-clamp-2 text-sm leading-snug font-medium transition-colors duration-200',
            ticked && 'text-muted-foreground line-through'
          )}
        >
          {task.title}
        </span>
        <RowDetails task={task} today={today} />
      </button>

      {!selecting && !unsaved && (
        <div className="flex shrink-0 items-center text-muted-foreground opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 has-data-[state=open]:opacity-100 [@media(hover:none)]:opacity-100">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={togglePlan}
            aria-label={`${inMyDay ? 'Remove' : 'Add'} ${task.title} ${inMyDay ? 'from' : 'to'} My Day`}
            title={inMyDay ? 'Remove from My Day' : 'Add to My Day'}
          >
            {inMyDay ? <SunDim /> : <Sun />}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${task.title}`}>
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuItem onSelect={() => openTask(task.id)}>
                <Pencil />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => start('work', { type: 'task', id: task.id, title: task.title })}
              >
                <Timer />
                Start focus
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => toggleSelected(task.id)}>
                <CheckSquare />
                Select
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => setConfirming(true)}>
                <Trash2 />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Delete this task?"
        description={`"${task.title}" will be deleted. This can't be undone.`}
        confirmLabel="Delete task"
        onConfirm={() => remove.mutate([task])}
      />
    </div>
  )
})
