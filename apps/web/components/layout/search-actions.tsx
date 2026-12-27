'use client'

import { ListPlus, Pause, Play, Repeat2, Sparkles, Timer } from 'lucide-react'
import type { ElementType, KeyboardEvent } from 'react'
import { toast } from 'sonner'
import { useFocus } from '@/components/productivity/focus/focus-provider'
import { parseQuickAdd } from '@/components/productivity/todo/parse-quick-add'
import { dayLabel, timeLabel } from '@/components/productivity/todo/task-views'
import { useCreateTask } from '@/components/productivity/todo/use-tasks'
import { useToday } from '@/lib/hooks/use-today'

interface Action {
  label: string
  icon: ElementType
  run: () => void
}

/** Up and Down walk through the input and the actions below it. */
export function moveFocus(event: KeyboardEvent<HTMLElement>) {
  const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
  if (!step) return
  const stops = [...event.currentTarget.querySelectorAll<HTMLElement>('[data-stop]')]
  const next = stops[stops.indexOf(event.target as HTMLElement) + step]
  if (!next) return
  event.preventDefault()
  next.focus()
}

/** Things to do without leaving the page. Typing offers to ask it or to save it as a task. */
export function SearchActions({
  query,
  onAsk,
  onNewHabit,
  onDone
}: {
  query: string
  onAsk: () => void
  onNewHabit: () => void
  onDone: () => void
}) {
  const today = useToday()
  const create = useCreateTask()
  const { timer, start, pause, resume } = useFocus()
  const typed = query.trim()
  const task = today && typed ? parseQuickAdd(typed, today) : null

  const always: Action[] = [
    timer === null
      ? { label: 'Start focus', icon: Timer, run: () => start('work', null) }
      : timer.endsAt === null
        ? { label: 'Resume focus timer', icon: Play, run: resume }
        : { label: 'Pause focus timer', icon: Pause, run: pause },
    { label: 'New habit', icon: Repeat2, run: onNewHabit }
  ]
  const actions = always.filter((a) => a.label.toLowerCase().includes(typed.toLowerCase()))

  if (today && task?.title) {
    const { title, dueDate, dueTime } = task
    const due = [dueDate && dayLabel(dueDate, today), dueTime && timeLabel(dueTime)]
    actions.unshift({
      label: [`Add task “${title}”`, ...due].filter(Boolean).join(', '),
      icon: ListPlus,
      // A promise, because this list is gone by the time the server answers.
      run: () =>
        create.mutateAsync(task).then(
          () => toast.success(`Added “${title}”`),
          () => {} // The hook has already said so.
        )
    })
  }

  return (
    <ul className="p-2" aria-label="Actions">
      {typed && (
        <li>
          <ActionButton label={`Ask “${typed}”`} icon={Sparkles} hint="Enter" onClick={onAsk} />
        </li>
      )}
      {actions.map(({ label, icon, run }) => (
        <li key={label}>
          <ActionButton
            label={label}
            icon={icon}
            onClick={() => {
              run()
              onDone()
            }}
          />
        </li>
      ))}
    </ul>
  )
}

function ActionButton({
  label,
  icon: Icon,
  hint,
  onClick
}: {
  label: string
  icon: ElementType
  hint?: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      data-stop
      onClick={onClick}
      className="flex min-h-10 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm outline-none transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {hint && <kbd className="font-mono text-xs text-muted-foreground">{hint}</kbd>}
    </button>
  )
}
