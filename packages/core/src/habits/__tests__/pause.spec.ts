import { describe, expect, it } from 'vitest'
import { resumedPauses } from '../pause'
import { completionRate } from '../rate'
import { outcomeOn } from '../schedule'
import { currentStreak, longestStreak } from '../streak'
import { isListedOn, needsAttention } from '../summary'
import { weeklyProgress } from '../weekly'
import { habit, run } from './fixtures'

const TODAY = '2026-09-16' // Wednesday

describe('paused habits', () => {
  // Done 1 to 5 September, away 6 to 13, back since the 14th.
  const away = habit({ pauses: [{ from: '2026-09-06', to: '2026-09-13' }] })
  const logs = [...run('2026-09-01', 5), ...run('2026-09-14', 3)]

  it('keep their streak and their rate', () => {
    expect(currentStreak(away, logs, TODAY).length).toBe(8)
    expect(longestStreak(away, logs, TODAY).length).toBe(8)
    expect(completionRate(away, logs, '2026-09-01', TODAY, TODAY).rate).toBe(1)
  })

  it('are not due, listed or reminded about', () => {
    const paused = habit({ pauses: [{ from: '2026-09-15', to: null }] })
    expect(outcomeOn(paused, new Map(), TODAY, TODAY)).toBe('not_due')
    expect(isListedOn(paused, [], TODAY)).toBe(false)
    expect(needsAttention(paused, [], TODAY)).toBe(false)
  })

  it('ask for less in a week that is partly paused', () => {
    const gym = habit({
      frequencyType: 'times_per_week',
      frequencyValues: 3,
      pauses: [{ from: '2026-09-07', to: '2026-09-12' }]
    })
    expect(weeklyProgress(gym, [], '2026-09-07', TODAY).target).toBe(1)
    const wholeWeek = { ...gym, pauses: [{ from: '2026-09-07', to: '2026-09-13' }] }
    expect(weeklyProgress(wholeWeek, [], '2026-09-07', TODAY).state).toBe('paused')
  })

  it('are due again from the day they resume', () => {
    const pauses = [
      { from: '2026-08-01', to: '2026-08-05' },
      { from: '2026-09-10', to: null },
      { from: '2026-09-16', to: '2026-09-20' }
    ]
    expect(resumedPauses(pauses, TODAY)).toEqual([
      { from: '2026-08-01', to: '2026-08-05' },
      { from: '2026-09-10', to: '2026-09-15' }
    ])
  })
})
