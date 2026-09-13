import { describe, expect, it } from 'vitest'
import {
  deriveLogStatus,
  indexLogs,
  isDueOn,
  isSatisfied,
  outcomeOn,
  scheduledWeekdays,
  timesPerWeek
} from '../schedule'
import { habit, log } from './fixtures'

const TODAY = '2026-09-16' // Wednesday
const mwf = habit({ frequencyType: 'specific_days', frequencyValues: [1, 3, 5] })

describe('isDueOn', () => {
  it('respects the start date', () => {
    expect(isDueOn(habit({ startDate: '2026-09-10' }), '2026-09-09')).toBe(false)
    expect(isDueOn(habit({ startDate: '2026-09-10' }), '2026-09-10')).toBe(true)
  })

  it('only schedules listed weekdays for specific_days', () => {
    expect(isDueOn(mwf, '2026-09-14')).toBe(true) // Mon
    expect(isDueOn(mwf, '2026-09-15')).toBe(false) // Tue
    expect(isDueOn(mwf, '2026-09-16')).toBe(true) // Wed
  })

  it('treats every day as eligible for times_per_week', () => {
    expect(
      isDueOn(habit({ frequencyType: 'times_per_week', frequencyValues: 3 }), '2026-09-15')
    ).toBe(true)
  })

  it('normalises frequency values', () => {
    expect(
      scheduledWeekdays(
        habit({ frequencyType: 'specific_days', frequencyValues: [5, 1, 1, 9, -1] })
      )
    ).toEqual([1, 5])
    expect(timesPerWeek(habit({ frequencyType: 'times_per_week', frequencyValues: 12 }))).toBe(7)
    expect(timesPerWeek(habit({ frequencyType: 'times_per_week', frequencyValues: [2] }))).toBe(2)
  })
})

describe('isSatisfied', () => {
  const water = habit({ type: 'numeric', targetValue: 8 })
  it('needs value >= target for numeric habits regardless of stored status', () => {
    expect(isSatisfied(water, log('2026-09-16', 'completed', 8))).toBe(true)
    expect(isSatisfied(water, log('2026-09-16', 'completed', 12))).toBe(true)
    expect(isSatisfied(water, log('2026-09-16', 'completed', 3))).toBe(false)
    expect(isSatisfied(water, log('2026-09-16', 'partial', 3))).toBe(false)
  })
  it('accepts a value-less completion (e.g. "Mark done" from a notification)', () => {
    expect(isSatisfied(water, log('2026-09-16', 'completed'))).toBe(true)
  })
  it('never counts skipped or missed', () => {
    expect(isSatisfied(habit(), log('2026-09-16', 'skipped'))).toBe(false)
    expect(isSatisfied(habit(), log('2026-09-16', 'missed'))).toBe(false)
  })
})

describe('deriveLogStatus', () => {
  const water = habit({ type: 'numeric', targetValue: 8 })
  it('derives partial/completed from the value', () => {
    expect(deriveLogStatus(water, { value: 3 })).toBe('partial')
    expect(deriveLogStatus(water, { value: 8 })).toBe('completed')
    expect(deriveLogStatus(water, { value: 10, status: 'completed' })).toBe('completed')
  })
  it('returns null (delete the row) when a numeric habit goes back to zero', () => {
    expect(deriveLogStatus(water, { value: 0 })).toBeNull()
    expect(deriveLogStatus(water, {})).toBeNull()
  })
  it('passes explicit skip/missed through', () => {
    expect(deriveLogStatus(water, { status: 'skipped', value: 3 })).toBe('skipped')
    expect(deriveLogStatus(habit(), { status: 'missed' })).toBe('missed')
    expect(deriveLogStatus(habit(), {})).toBe('completed')
  })
})

describe('outcomeOn', () => {
  it('classifies every kind of day', () => {
    const logs = indexLogs([
      log('2026-09-14', 'completed'),
      log('2026-09-12', 'skipped'),
      log('2026-09-11', 'missed')
    ])
    const h = habit({ startDate: '2026-09-10' })
    expect(outcomeOn(h, logs, '2026-09-17', TODAY)).toBe('future')
    expect(outcomeOn(h, logs, '2026-09-09', TODAY)).toBe('before_start')
    expect(outcomeOn(h, logs, TODAY, TODAY)).toBe('pending')
    expect(outcomeOn(h, logs, '2026-09-15', TODAY)).toBe('missed')
    expect(outcomeOn(h, logs, '2026-09-14', TODAY)).toBe('completed')
    expect(outcomeOn(h, logs, '2026-09-12', TODAY)).toBe('skipped')
    expect(outcomeOn(h, logs, '2026-09-11', TODAY)).toBe('missed')
  })

  it('does not call an unscheduled day missed', () => {
    expect(outcomeOn(mwf, indexLogs([]), '2026-09-15', TODAY)).toBe('not_due')
  })

  it('shows a bonus completion on an unscheduled day', () => {
    expect(outcomeOn(mwf, indexLogs([log('2026-09-15')]), '2026-09-15', TODAY)).toBe('completed')
  })

  it('never marks a single unlogged day missed for times_per_week', () => {
    const tpw = habit({ frequencyType: 'times_per_week', frequencyValues: 3 })
    expect(outcomeOn(tpw, indexLogs([]), '2026-09-15', TODAY)).toBe('not_due')
    expect(outcomeOn(tpw, indexLogs([]), TODAY, TODAY)).toBe('pending')
  })

  it('reports partial numeric progress', () => {
    const water = habit({ type: 'numeric', targetValue: 8 })
    expect(outcomeOn(water, indexLogs([log(TODAY, 'partial', 3)]), TODAY, TODAY)).toBe('partial')
  })
})
