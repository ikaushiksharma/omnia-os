import type { DayKey } from '../dates/day-key'

/** A due date is a calendar day stored as midnight UTC: read it as a day, never as an instant. */
export function dueDay(dueDate: string | Date): DayKey {
  return (typeof dueDate === 'string' ? dueDate : dueDate.toISOString()).slice(0, 10)
}

/** Overdue starts the day after the due date, and a finished task is never overdue. */
export function isOverdue(
  task: { dueDate: string | Date | null; completedAt: string | Date | null },
  today: DayKey
): boolean {
  return !task.completedAt && task.dueDate !== null && dueDay(task.dueDate) < today
}
