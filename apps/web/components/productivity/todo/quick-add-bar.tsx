'use client'

import type { CreateQuickTaskInput } from '@repo/api-client'
import { CalendarDays, Clock, Plus, Tag } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { useToday } from '@/lib/hooks/use-today'
import { parseQuickAdd, type QuickAdd } from './parse-quick-add'
import { PriorityBadge } from './priority'
import { dayLabel, timeLabel } from './task-views'
import { useCreateTask } from './use-tasks'

const CHIP = 'inline-flex items-center gap-1 text-xs font-medium text-foreground'

/** What will be saved besides the title, so a misread word is seen before Enter. */
function Understood({ parsed, today }: { parsed: QuickAdd; today: string }) {
  return (
    <>
      {parsed.dueDate && (
        <span className={CHIP}>
          <CalendarDays className="size-3 text-muted-foreground" aria-hidden />
          {dayLabel(parsed.dueDate, today)}
        </span>
      )}
      {parsed.dueTime && (
        <span className={CHIP}>
          <Clock className="size-3 text-muted-foreground" aria-hidden />
          {timeLabel(parsed.dueTime)}
        </span>
      )}
      {parsed.priority && <PriorityBadge priority={parsed.priority} className="text-foreground" />}
      {parsed.labels.map((label) => (
        <span key={label} className={CHIP}>
          <Tag className="size-3 text-muted-foreground" aria-hidden />
          {label}
        </span>
      ))}
    </>
  )
}

/** Adds a personal task from one line, such as "Pay rent tomorrow 6pm high". */
export function QuickAddBar({
  placeholder = 'Add a task, like "Pay rent tomorrow 6pm"',
  planToday = false,
  defaults,
  accessory,
  autoFocus,
  onAdded,
  className
}: {
  placeholder?: string
  /** Puts the task in My Day, unless it was given another day. */
  planToday?: boolean
  /** Extra fields sent with every task, e.g. the matrix quadrant. */
  defaults?: Omit<CreateQuickTaskInput, 'title'>
  /** Shown at the end of the bar, e.g. a quadrant picker. */
  accessory?: ReactNode
  autoFocus?: boolean
  onAdded?: () => void
  className?: string
}) {
  const today = useToday()
  const create = useCreateTask()
  const [value, setValue] = useState('')
  const [asTyped, setAsTyped] = useState(false)

  const parsed = today && !asTyped ? parseQuickAdd(value, today) : null
  const understood = parsed && (parsed.dueDate || parsed.priority || parsed.labels.length > 0)

  function change(next: string) {
    setValue(next)
    if (!next) setAsTyped(false)
  }

  function submit() {
    const title = parsed?.title ?? value.trim()
    if (!title) return
    const { dueDate, dueTime, priority, labels } = parsed ?? {}
    create.mutate({
      ...defaults,
      title,
      dueDate,
      dueTime,
      priority,
      labels,
      myDayDate: planToday && (!dueDate || dueDate === today) ? new Date().toISOString() : undefined
    })
    change('')
    onAdded?.()
  }

  return (
    <div className={className}>
      <div className="flex items-center gap-2 rounded-lg border border-input bg-card py-1.5 pr-1.5 pl-3 shadow-2xs transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20">
        <Plus className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <input
          value={value}
          // biome-ignore lint/a11y/noAutofocus: only set by dialogs opened to add a task
          autoFocus={autoFocus}
          onChange={(e) => change(e.target.value)}
          onKeyDown={(e) => {
            // Enter also confirms a word in Chinese or Japanese keyboards.
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) submit()
            if (e.key === 'Escape' && value) {
              e.stopPropagation()
              change('')
            }
          }}
          aria-label="New task"
          placeholder={placeholder}
          className="h-7 min-w-0 flex-1 bg-transparent text-sm placeholder:text-muted-foreground focus:outline-none"
        />
        {accessory}
      </div>
      {understood && today && (
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 px-1" aria-live="polite">
          <Understood parsed={parsed} today={today} />
          <button
            type="button"
            onClick={() => setAsTyped(true)}
            className="rounded text-xs text-muted-foreground underline-offset-2 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            Keep as typed
          </button>
        </div>
      )}
    </div>
  )
}
