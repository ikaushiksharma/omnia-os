import { describe, expect, it } from 'vitest'
import { axisTicks, linePath, segments, type XY } from '../area-path'

describe('axisTicks', () => {
  it('starts at zero and covers the highest value in whole steps', () => {
    for (const max of [0, 1, 3, 7, 19, 75, 100, 480]) {
      const ticks = axisTicks(max)
      expect(ticks[0]).toBe(0)
      expect(ticks.at(-1)).toBeGreaterThanOrEqual(max)
      expect(ticks.every(Number.isInteger)).toBe(true)
      expect(ticks.length).toBeLessThanOrEqual(6)
    }
  })
})

describe('linePath', () => {
  it('stays within the points it passes through', () => {
    const points: XY[] = [
      [0, 100],
      [10, 100],
      [20, 0],
      [30, 100],
      [40, 100]
    ]
    const ys = [...linePath(points).matchAll(/-?[\d.]+ (-?[\d.]+)/g)].map((m) => Number(m[1]))
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...ys)).toBeLessThanOrEqual(100)
  })

  it('draws a dot for one point and nothing for none', () => {
    expect(linePath([[5, 5]])).toContain('h.01')
    expect(linePath([])).toBe('')
  })
})

describe('segments', () => {
  it('breaks the line where a value is missing', () => {
    const runs = segments([null, [1, 1], [2, 2], null, null, [5, 5]])
    expect(runs.map((run) => run.length)).toEqual([2, 1])
  })
})
