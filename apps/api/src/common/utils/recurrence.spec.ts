import { calculateNextOccurrence } from './recurrence'

const day = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-')

describe('calculateNextOccurrence', () => {
  it('keeps a monthly task in the next month when that month is shorter', () => {
    const next = calculateNextOccurrence(new Date(2026, 0, 31), { type: 'monthly', interval: 1 })
    expect(day(next)).toBe('2026-2-28')
  })

  it('returns to the chosen day after a short month', () => {
    const rule = { type: 'monthly', interval: 1, dayOfMonth: 31 } as const
    expect(day(calculateNextOccurrence(new Date(2026, 1, 28), rule))).toBe('2026-3-31')
  })
})
