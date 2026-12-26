export interface RecurrenceRule {
  type: 'daily' | 'weekly' | 'monthly'
  interval: number
  daysOfWeek?: number[] // 0 = Sunday … 6 = Saturday
  dayOfMonth?: number
}

/**
 * Given a completion date and a recurrence rule, returns the next due date.
 */
export function calculateNextOccurrence(from: Date, rule: RecurrenceRule): Date {
  const next = new Date(from)

  switch (rule.type) {
    case 'daily': {
      next.setDate(next.getDate() + rule.interval)
      break
    }

    case 'weekly': {
      const days = rule.daysOfWeek?.length
        ? [...rule.daysOfWeek].sort((a, b) => a - b)
        : [from.getDay()]
      // Walk forward day-by-day, looking for the first matching weekday
      // that is at least (interval * 7 - 6) days away.
      const minDaysAhead = Math.max(1, (rule.interval - 1) * 7 + 1)
      const candidate = new Date(from)
      candidate.setDate(candidate.getDate() + minDaysAhead)
      for (let i = 0; i < 14; i++) {
        if (days.includes(candidate.getDay())) return candidate
        candidate.setDate(candidate.getDate() + 1)
      }
      // Fallback
      next.setDate(next.getDate() + 7 * rule.interval)
      break
    }

    case 'monthly': {
      const targetDay = rule.dayOfMonth ?? from.getDate()
      // From the 1st, or 31 January plus a month would overflow into March.
      next.setDate(1)
      next.setMonth(next.getMonth() + rule.interval)
      // Clamp to last day of the target month
      const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate()
      next.setDate(Math.min(targetDay, lastDay))
      break
    }
  }

  return next
}
