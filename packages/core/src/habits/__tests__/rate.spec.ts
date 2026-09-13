import { describe, expect, it } from 'vitest'
import { completionRate } from '../rate'
import { needsAttention, summarize } from '../summary'
import { weeklyProgress } from '../weekly'
import { habit, log, run } from './fixtures'

const TODAY = '2026-09-16'

describe('completionRate', () => {
  it('excludes skipped days and an unlogged today from the denominator', () => {
    const logs = [
      log('2026-09-10'),
      log('2026-09-11'),
      log('2026-09-12', 'skipped'),
      log('2026-09-14')
    ]
    // due 10,11,13,14,15 (12 skipped, 16 pending) → completed 3 of 5
    expect(completionRate(habit(), logs, '2026-09-10', TODAY, TODAY)).toEqual({
      completed: 3,
      due: 5,
      rate: 0.6
    })
  })

  it('only counts scheduled days', () => {
    const mwf = habit({ frequencyType: 'specific_days', frequencyValues: [1, 3, 5] })
    // 09-07..09-13 → Mon, Wed, Fri due
    const r = completionRate(
      mwf,
      [log('2026-09-07'), log('2026-09-09')],
      '2026-09-07',
      '2026-09-13',
      TODAY
    )
    expect(r).toEqual({ completed: 2, due: 3, rate: 2 / 3 })
  })

  it('clamps to the start date', () => {
    const h = habit({ startDate: '2026-09-15' })
    expect(completionRate(h, [log('2026-09-15')], '2026-08-01', TODAY, TODAY)).toEqual({
      completed: 1,
      due: 1,
      rate: 1
    })
  })

  it('returns a null rate when nothing was due', () => {
    expect(completionRate(habit({ startDate: TODAY }), [], TODAY, TODAY, TODAY).rate).toBeNull()
  })

  it('measures times_per_week by week, not penalising an open current week', () => {
    const tpw = habit({
      frequencyType: 'times_per_week',
      frequencyValues: 3,
      startDate: '2026-09-07'
    })
    const logs = [log('2026-09-07'), log('2026-09-09'), log('2026-09-14')]
    // week 09-07: 2 of 3 (settled); week 09-14: 1 done, still on track → credited 1 of 1
    expect(completionRate(tpw, logs, '2026-09-07', TODAY, TODAY)).toEqual({
      completed: 3,
      due: 4,
      rate: 0.75
    })
  })
})

describe('weeklyProgress', () => {
  const tpw = habit({
    frequencyType: 'times_per_week',
    frequencyValues: 3,
    startDate: '2026-09-01'
  })
  it('reports state through the week', () => {
    expect(weeklyProgress(tpw, [log('2026-09-14')], TODAY, TODAY)).toMatchObject({
      weekStart: '2026-09-14',
      weekEnd: '2026-09-20',
      done: 1,
      target: 3,
      remainingEligibleDays: 5,
      state: 'on_track'
    })
    expect(weeklyProgress(tpw, [], '2026-09-19', '2026-09-19').state).toBe('failed')
    expect(weeklyProgress(tpw, [], '2026-09-18', '2026-09-18').state).toBe('at_risk')
    expect(weeklyProgress(tpw, run('2026-09-14', 3), TODAY, TODAY).state).toBe('met')
  })
  it('pauses a week that is entirely skipped', () => {
    expect(weeklyProgress(tpw, run('2026-09-07', 7, 'skipped'), '2026-09-07', TODAY).state).toBe(
      'paused'
    )
  })
})

describe('summarize / needsAttention', () => {
  it('aggregates stats', () => {
    const stats = summarize(habit({ startDate: '2026-09-01' }), run('2026-09-10', 6), TODAY)
    expect(stats.currentStreak.length).toBe(6)
    expect(stats.totalCompletions).toBe(6)
    expect(stats.lastCompletedOn).toBe('2026-09-15')
    // 09-10..09-16: six completed due days, today still pending
    expect(stats.last7).toEqual({ completed: 6, due: 6, rate: 1 })
  })

  it('only nags for habits still open today', () => {
    expect(needsAttention(habit(), [], TODAY)).toBe(true)
    expect(needsAttention(habit(), [log(TODAY)], TODAY)).toBe(false)
    expect(needsAttention(habit(), [log(TODAY, 'skipped')], TODAY)).toBe(false)
    const mwf = habit({ frequencyType: 'specific_days', frequencyValues: [1, 5] })
    expect(needsAttention(mwf, [], TODAY)).toBe(false) // Wednesday not scheduled
    const tpw = habit({ frequencyType: 'times_per_week', frequencyValues: 2 })
    expect(needsAttention(tpw, [log('2026-09-14'), log('2026-09-15')], TODAY)).toBe(false)
    expect(needsAttention(tpw, [log('2026-09-14')], TODAY)).toBe(true)
  })
})
