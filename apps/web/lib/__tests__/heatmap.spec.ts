import { addDaysKey } from '@repo/core'
import { describe, expect, it } from 'vitest'
import { monthLabels } from '../heatmap'

const weeksFrom = (monday: string, count: number) =>
  Array.from({ length: count }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => ({ date: addDaysKey(monday, w * 7 + d) }))
  )

describe('monthLabels', () => {
  it('names each month once, at its first week', () => {
    expect(monthLabels(weeksFrom('2026-06-01', 13)).map((l) => l.week)).toEqual([0, 5, 9])
  })

  it('drops a name that has no room before the next month or the end', () => {
    // One week of June, all of July, two weeks of August.
    expect(monthLabels(weeksFrom('2026-06-29', 7)).map((l) => l.week)).toEqual([1])
  })
})
