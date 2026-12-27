export interface RecurrenceRule {
  type: 'daily' | 'weekly' | 'monthly'
  interval: number
  daysOfWeek?: number[] // 0 = Sunday … 6 = Saturday
  dayOfMonth?: number
}

/**
 * Given a due date and a recurrence rule, returns the next due date. Due dates are midnight UTC of
 * their day, so all the maths is in UTC.
 */
export function calculateNextOccurrence(from: Date, rule: RecurrenceRule): Date {
  const next = new Date(from)

  switch (rule.type) {
    case 'daily': {
      next.setUTCDate(next.getUTCDate() + rule.interval)
      break
    }

    case 'weekly': {
      const days = rule.daysOfWeek?.length
        ? [...rule.daysOfWeek].sort((a, b) => a - b)
        : [from.getUTCDay()]
      // Walk forward day-by-day, looking for the first matching weekday
      // that is at least (interval * 7 - 6) days away.
      const minDaysAhead = Math.max(1, (rule.interval - 1) * 7 + 1)
      const candidate = new Date(from)
      candidate.setUTCDate(candidate.getUTCDate() + minDaysAhead)
      for (let i = 0; i < 14; i++) {
        if (days.includes(candidate.getUTCDay())) return candidate
        candidate.setUTCDate(candidate.getUTCDate() + 1)
      }
      // Fallback
      next.setUTCDate(next.getUTCDate() + 7 * rule.interval)
      break
    }

    case 'monthly': {
      const targetDay = rule.dayOfMonth ?? from.getUTCDate()
      // From the 1st, or 31 January plus a month would overflow into March.
      next.setUTCDate(1)
      next.setUTCMonth(next.getUTCMonth() + rule.interval)
      // Clamp to last day of the target month
      const lastDay = new Date(
        Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)
      ).getUTCDate()
      next.setUTCDate(Math.min(targetDay, lastDay))
      break
    }
  }

  return next
}
