import type { Streak } from './types'

const MILESTONES: Record<Streak['unit'], number[]> = {
  days: [7, 14, 30, 60, 100, 200, 365],
  weeks: [4, 8, 12, 26, 52]
}

/** The next streak length worth celebrating. After a year, every further year. */
export function nextMilestone({ length, unit }: Streak): number {
  const list = MILESTONES[unit]
  const year = list[list.length - 1] as number
  return list.find((n) => n > length) ?? (Math.floor(length / year) + 1) * year
}

export function isMilestone(streak: Streak): boolean {
  return (
    streak.length > 0 && nextMilestone({ ...streak, length: streak.length - 1 }) === streak.length
  )
}
