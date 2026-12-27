import { describe, expect, it } from 'vitest'
import { isMilestone, nextMilestone } from '../milestone'

describe('streak milestones', () => {
  it('point at the next length, then at every further year', () => {
    expect(nextMilestone({ length: 0, unit: 'days' })).toBe(7)
    expect(nextMilestone({ length: 7, unit: 'days' })).toBe(14)
    expect(nextMilestone({ length: 365, unit: 'days' })).toBe(730)
    expect(nextMilestone({ length: 5, unit: 'weeks' })).toBe(8)
  })

  it('are reached only on the exact length', () => {
    expect([0, 6, 7, 8, 730].map((length) => isMilestone({ length, unit: 'days' }))).toEqual([
      false,
      false,
      true,
      false,
      true
    ])
  })
})
