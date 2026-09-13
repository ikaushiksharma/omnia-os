import { describe, expect, it } from 'vitest'
import { dayLabel, frequencyLabel, isItemDone, streakLabel } from '../habit-display'
import { predictLog } from '../use-habit-actions'
import { makeHabit } from './fixtures'

const D = '2026-09-16'

describe('predictLog (optimistic rows match the server)', () => {
  const water = makeHabit({ type: 'numeric', targetValue: 8, unit: 'glasses', stepValue: 1 })

  it('derives partial / completed from a numeric value, and clears at zero', () => {
    expect(predictLog(water, null, D, { kind: 'set', input: { value: 3 } })?.status).toBe('partial')
    expect(predictLog(water, null, D, { kind: 'set', input: { value: 9 } })?.status).toBe(
      'completed'
    )
    expect(predictLog(water, null, D, { kind: 'set', input: { value: 0 } })).toBeNull()
  })

  it('fills the target when a numeric habit is marked done without a value', () => {
    expect(
      predictLog(water, null, D, { kind: 'set', input: { status: 'completed' } })
    ).toMatchObject({ status: 'completed', value: 8 })
  })

  it('keeps status and value when only the note changes', () => {
    const current = {
      habitId: 'h1',
      date: D,
      status: 'partial' as const,
      value: 4,
      note: null,
      updatedAt: ''
    }
    expect(
      predictLog(water, current, D, { kind: 'set', input: { note: '  nice  ' } })
    ).toMatchObject({ status: 'partial', value: 4, note: 'nice' })
  })

  it('clears on a clear action and passes skip/missed through', () => {
    expect(predictLog(makeHabit(), null, D, { kind: 'clear' })).toBeNull()
    expect(
      predictLog(makeHabit(), null, D, { kind: 'set', input: { status: 'skipped' } })?.status
    ).toBe('skipped')
  })
})

describe('display helpers', () => {
  it('labels schedules the way people say them', () => {
    expect(frequencyLabel({ frequencyType: 'daily', frequencyValues: null })).toBe('Every day')
    expect(
      frequencyLabel({ frequencyType: 'specific_days', frequencyValues: [1, 2, 3, 4, 5] })
    ).toBe('Weekdays')
    expect(frequencyLabel({ frequencyType: 'specific_days', frequencyValues: [1, 3, 5] })).toBe(
      'Mon, Wed, Fri'
    )
    expect(frequencyLabel({ frequencyType: 'times_per_week', frequencyValues: 3 })).toBe(
      '3× a week'
    )
    expect(frequencyLabel({ frequencyType: 'times_per_week', frequencyValues: 1 })).toBe(
      'Once a week'
    )
  })

  it('names nearby days', () => {
    expect(dayLabel('2026-09-16', '2026-09-16')).toBe('Today')
    expect(dayLabel('2026-09-15', '2026-09-16')).toBe('Yesterday')
    expect(streakLabel({ length: 2, unit: 'weeks' })).toBe('2-week streak')
  })

  it('counts a met weekly target as done', () => {
    expect(
      isItemDone({
        outcome: 'pending',
        weekly: {
          weekStart: '',
          weekEnd: '',
          done: 3,
          target: 3,
          remainingEligibleDays: 2,
          state: 'met'
        }
      })
    ).toBe(true)
    expect(isItemDone({ outcome: 'pending', weekly: null })).toBe(false)
  })
})
