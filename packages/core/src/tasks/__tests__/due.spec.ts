import { describe, expect, it } from 'vitest'
import { dueDay, isOverdue } from '../due'

const due = '2026-12-26T00:00:00.000Z'

describe('due dates', () => {
  it('reads the day whatever the zone', () => {
    expect(dueDay(due)).toBe('2026-12-26')
    expect(dueDay(new Date(due))).toBe('2026-12-26')
  })

  it('is not overdue on the due day, and is from the next day', () => {
    expect(isOverdue({ dueDate: due, completedAt: null }, '2026-12-26')).toBe(false)
    expect(isOverdue({ dueDate: due, completedAt: null }, '2026-12-27')).toBe(true)
  })

  it('never marks a finished or undated task overdue', () => {
    expect(isOverdue({ dueDate: due, completedAt: due }, '2026-12-30')).toBe(false)
    expect(isOverdue({ dueDate: null, completedAt: null }, '2026-12-30')).toBe(false)
  })
})
