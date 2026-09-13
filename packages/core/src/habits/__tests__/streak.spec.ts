import { describe, expect, it } from 'vitest'
import { addDaysKey } from '../../dates/day-key'
import { currentStreak, currentStreakDetail, longestStreak } from '../streak'
import { habit, log, run } from './fixtures'

const TODAY = '2026-09-16' // Wednesday

describe('daily streaks', () => {
  it('counts consecutive completed days up to yesterday while today is pending', () => {
    const logs = run('2026-09-06', 10) // 06..15
    expect(currentStreak(habit(), logs, TODAY)).toEqual({ length: 10, unit: 'days' })
  })

  it('includes today once completed', () => {
    const logs = run('2026-09-06', 11) // 06..16
    expect(currentStreak(habit(), logs, TODAY).length).toBe(11)
  })

  it('is broken by an unlogged past day', () => {
    const logs = [...run('2026-09-01', 5), ...run('2026-09-12', 4)] // gap 06..11
    expect(currentStreak(habit(), logs, TODAY).length).toBe(4)
  })

  it('is paused, not broken, by skipped days', () => {
    const logs = [
      ...run('2026-09-08', 4),
      log('2026-09-12', 'skipped'),
      log('2026-09-13', 'skipped'),
      ...run('2026-09-14', 2)
    ]
    expect(currentStreak(habit(), logs, TODAY).length).toBe(6)
  })

  it('is broken by an explicit missed', () => {
    const logs = [...run('2026-09-08', 5), log('2026-09-13', 'missed'), ...run('2026-09-14', 2)]
    expect(currentStreak(habit(), logs, TODAY).length).toBe(2)
  })

  it('does not break on in-progress numeric today, but past partial days break', () => {
    const water = habit({ type: 'numeric', targetValue: 8 })
    const good = (d: string) => log(d, 'completed', 8)
    expect(
      currentStreak(
        water,
        [good('2026-09-14'), good('2026-09-15'), log(TODAY, 'partial', 3)],
        TODAY
      ).length
    ).toBe(2)
    expect(
      currentStreak(
        water,
        [good('2026-09-13'), log('2026-09-14', 'partial', 5), good('2026-09-15')],
        TODAY
      ).length
    ).toBe(1)
  })

  it('stops at the start date', () => {
    const h = habit({ startDate: '2026-09-14' })
    expect(currentStreak(h, run('2026-09-10', 6), TODAY).length).toBe(2)
  })

  it('is unbounded (no look-back cap)', () => {
    const logs = run('2026-01-01', 258) // through 2026-09-15
    expect(addDaysKey('2026-01-01', 257)).toBe('2026-09-15')
    expect(currentStreak(habit(), logs, TODAY).length).toBe(258)
  })
})

describe('specific_days streaks', () => {
  const mwf = habit({ frequencyType: 'specific_days', frequencyValues: [1, 3, 5] })
  // Three perfect Mon/Wed/Fri weeks: this is the case that showed 1 / 1 / 9 before.
  const perfect = [
    '2026-08-24',
    '2026-08-26',
    '2026-08-28',
    '2026-08-31',
    '2026-09-02',
    '2026-09-04',
    '2026-09-07',
    '2026-09-09',
    '2026-09-11'
  ].map((d) => log(d))

  it('skips unscheduled days instead of breaking on them', () => {
    expect(currentStreak({ ...mwf, startDate: '2026-08-24' }, perfect, '2026-09-13').length).toBe(9)
  })

  it('keeps the streak through a pending scheduled today', () => {
    expect(currentStreak({ ...mwf, startDate: '2026-08-24' }, perfect, '2026-09-14').length).toBe(9)
  })

  it('breaks when a scheduled day passes unlogged', () => {
    expect(currentStreak({ ...mwf, startDate: '2026-08-24' }, perfect, '2026-09-15').length).toBe(0)
  })

  it('does not add bonus completions on unscheduled days', () => {
    const withBonus = [...perfect, log('2026-09-12')]
    expect(currentStreak({ ...mwf, startDate: '2026-08-24' }, withBonus, '2026-09-13').length).toBe(
      9
    )
  })
})

describe('times_per_week streaks', () => {
  const tpw = habit({
    frequencyType: 'times_per_week',
    frequencyValues: 3,
    startDate: '2026-08-24'
  })
  // Weeks start Monday: 08-24, 08-31, 09-07, 09-14 (current)
  const threeWeeksMet = [
    '2026-08-24',
    '2026-08-26',
    '2026-08-29',
    '2026-09-01',
    '2026-09-02',
    '2026-09-03',
    '2026-09-08',
    '2026-09-10',
    '2026-09-13'
  ].map((d) => log(d))

  it('counts met weeks and keeps an on-track current week open', () => {
    expect(currentStreak(tpw, threeWeeksMet, TODAY)).toEqual({ length: 3, unit: 'weeks' })
  })

  it('adds the current week once met', () => {
    const logs = [...threeWeeksMet, log('2026-09-14'), log('2026-09-15'), log('2026-09-16')]
    expect(currentStreak(tpw, logs, TODAY).length).toBe(4)
  })

  it('drops to zero once the current week can no longer be met', () => {
    // Sunday 09-20 with zero completions this week → failed
    expect(currentStreak(tpw, threeWeeksMet, '2026-09-20').length).toBe(0)
  })

  it('breaks on a past week that fell short', () => {
    const logs = threeWeeksMet.filter((l) => l.date !== '2026-09-02')
    expect(currentStreak(tpw, logs, TODAY).length).toBe(1)
  })

  it('shrinks the target when days are skipped', () => {
    // Week of 09-07: 5 skipped days → only 2 eligible → 2 completions meet it.
    const logs = [
      ...threeWeeksMet.filter((l) => l.date < '2026-09-07'),
      ...['2026-09-07', '2026-09-08', '2026-09-09', '2026-09-10', '2026-09-11'].map((d) =>
        log(d, 'skipped')
      ),
      log('2026-09-12'),
      log('2026-09-13')
    ]
    expect(currentStreak(tpw, logs, TODAY).length).toBe(3)
  })
})

describe('longestStreak', () => {
  it('finds the best past run even when the current one is short', () => {
    const logs = [...run('2026-08-01', 20), ...run('2026-09-14', 2)]
    expect(longestStreak(habit(), logs, TODAY)).toEqual({ length: 20, unit: 'days' })
    expect(currentStreak(habit(), logs, TODAY).length).toBe(2)
  })

  it('lets skipped days bridge a run', () => {
    const logs = [...run('2026-09-01', 3), log('2026-09-04', 'skipped'), ...run('2026-09-05', 3)]
    expect(longestStreak(habit(), logs, TODAY).length).toBe(6)
  })

  it('counts weeks for times_per_week', () => {
    const tpw = habit({
      frequencyType: 'times_per_week',
      frequencyValues: 1,
      startDate: '2026-08-24'
    })
    const logs = ['2026-08-24', '2026-09-01', '2026-09-09'].map((d) => log(d))
    expect(longestStreak(tpw, logs, TODAY)).toEqual({ length: 3, unit: 'weeks' })
  })
})

describe('currentStreakDetail', () => {
  it('reports whether the walk ran into the start date', () => {
    const logs = run('2026-09-01', 15) // through 09-15
    expect(currentStreakDetail(habit({ startDate: '2026-09-05' }), logs, TODAY)).toEqual({
      length: 11,
      unit: 'days',
      reachedStart: true
    })
    expect(currentStreakDetail(habit({ startDate: '2026-08-01' }), logs, TODAY).reachedStart).toBe(
      false
    )
  })
})
