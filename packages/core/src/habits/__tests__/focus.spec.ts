import { describe, expect, it } from 'vitest'
import { habitUnitsPerMinute } from '../focus'

describe('habitUnitsPerMinute', () => {
  it('counts minutes as they are and hours as a sixtieth', () => {
    expect(30 * (habitUnitsPerMinute(' Min ') ?? 0)).toBe(30)
    expect(90 * (habitUnitsPerMinute('hours') ?? 0)).toBe(1.5)
  })

  it('refuses units that are not time', () => {
    expect(habitUnitsPerMinute('glasses')).toBeNull()
    expect(habitUnitsPerMinute(null)).toBeNull()
  })
})
