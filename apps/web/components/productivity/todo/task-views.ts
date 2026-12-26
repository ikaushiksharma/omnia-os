import type { Task, TaskWithProject } from '@repo/api-client'
import { addDaysKey, type DayKey, dayKeyToLocalDate, dueDay, isOverdue, toDayKey } from '@repo/core'

/** The user's own day a task was put in My Day. */
export function plannedDay(task: Pick<Task, 'myDayDate'>): DayKey | null {
  return task.myDayDate ? toDayKey(new Date(task.myDayDate)) : null
}

/** Soonest due first, undated last. */
export function byDue(a: Task, b: Task): number {
  const key = (t: Task) => (t.dueDate ? dueDay(t.dueDate) + (t.dueTime ?? '24') : '9999')
  return key(a).localeCompare(key(b))
}

/**
 * Splits open tasks for My Day. Every task lands in exactly one list, so nothing planned
 * earlier or overdue can drop out of sight.
 */
export function splitDay(tasks: TaskWithProject[], today: DayKey) {
  const planned: TaskWithProject[] = []
  const leftOver: TaskWithProject[] = []
  const toPlan: TaskWithProject[] = []
  for (const task of tasks) {
    const day = plannedDay(task)
    if (day === today) planned.push(task)
    else if ((day && day < today) || isOverdue(task, today)) leftOver.push(task)
    else toPlan.push(task)
  }
  planned.sort((a, b) => a.dayOrder - b.dayOrder)
  return { planned, leftOver: leftOver.sort(byDue), toPlan: toPlan.sort(byDue) }
}

export interface DueGroup {
  label: string
  tasks: TaskWithProject[]
}

/** Dated tasks as Overdue, one group per day for the coming week, then Later. */
export function groupByDue(tasks: TaskWithProject[], today: DayKey): DueGroup[] {
  const lastDay = addDaysKey(today, 7)
  const groups = new Map<string, DueGroup>()
  for (const task of tasks.filter((t) => t.dueDate).sort(byDue)) {
    const day = dueDay(task.dueDate as string)
    const label = day < today ? 'Overdue' : day > lastDay ? 'Later' : dayLabel(day, today)
    const group = groups.get(label) ?? { label, tasks: [] }
    group.tasks.push(task)
    groups.set(label, group)
  }
  return [...groups.values()]
}

export function dayLabel(day: DayKey, today: DayKey): string {
  if (day === today) return 'Today'
  if (day === addDaysKey(today, 1)) return 'Tomorrow'
  if (day === addDaysKey(today, -1)) return 'Yesterday'
  const date = dayKeyToLocalDate(day)
  if (day > today && day <= addDaysKey(today, 7)) {
    return date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })
  }
  const sameYear = day.slice(0, 4) === today.slice(0, 4)
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    ...(!sameYear && { year: 'numeric' })
  })
}

/** "18:00" in the reader's own clock style. */
export function timeLabel(time: string): string {
  return new Date(`2000-01-01T${time}`).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit'
  })
}
