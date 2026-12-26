import { calculateNextOccurrence } from './recurrence'

// Due dates are midnight UTC of their day.
const on = (day: string) => new Date(`${day}T00:00:00Z`)
const day = (d: Date) => d.toISOString().slice(0, 10)

describe('calculateNextOccurrence', () => {
  it('keeps a monthly task in the next month when that month is shorter', () => {
    const next = calculateNextOccurrence(on('2026-01-31'), { type: 'monthly', interval: 1 })
    expect(day(next)).toBe('2026-02-28')
  })

  it('returns to the chosen day after a short month', () => {
    const rule = { type: 'monthly', interval: 1, dayOfMonth: 31 } as const
    expect(day(calculateNextOccurrence(on('2026-02-28'), rule))).toBe('2026-03-31')
  })
})
