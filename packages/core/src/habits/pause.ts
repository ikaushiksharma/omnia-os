import { addDaysKey, type DayKey } from '../dates/day-key'

/** A break from a habit, both days included. `to` is null until the user resumes. */
export interface HabitPause {
  from: DayKey
  to: DayKey | null
}

export function isPausedOn(habit: { pauses?: HabitPause[] }, date: DayKey): boolean {
  return (habit.pauses ?? []).some((p) => p.from <= date && (p.to === null || date <= p.to))
}

/** Ends every current and planned break, so the habit is due again from `today`. */
export function resumedPauses(pauses: HabitPause[], today: DayKey): HabitPause[] {
  return pauses
    .filter((p) => p.from < today)
    .map((p) => (p.to === null || p.to >= today ? { ...p, to: addDaysKey(today, -1) } : p))
}
