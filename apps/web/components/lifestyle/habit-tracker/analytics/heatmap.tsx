'use client'

import type { HabitAnalyticsOverview } from '@repo/api-client'
import { dayKeyToLocalDate, weekdayOf } from '@repo/core'
import { cn } from '@repo/ui/lib/utils'

const LEVEL_COLOR = [
  'var(--viz-seq-0)',
  'var(--viz-seq-1)',
  'var(--viz-seq-2)',
  'var(--viz-seq-3)',
  'var(--viz-seq-4)'
]
const LEVEL_LABEL = ['Nothing done', 'Under a third', 'Under two thirds', 'Most', 'Everything']

/**
 * A year of days, one column per week (Monday on top). Intensity is the share of that day's
 * scheduled habits that were done — relative, so 2 of 2 reads the same as 8 of 8.
 */
export function Heatmap({ cells }: { cells: HabitAnalyticsOverview['heatmap'] }) {
  if (cells.length === 0) return null
  // Pad the first column so rows line up with weekdays.
  const lead = (weekdayOf(cells[0]!.date) + 6) % 7
  const padded: (HabitAnalyticsOverview['heatmap'][number] | null)[] = [
    ...Array(lead).fill(null),
    ...cells
  ]
  const weeks: (typeof padded)[] = []
  for (let i = 0; i < padded.length; i += 7) weeks.push(padded.slice(i, i + 7))

  const monthLabels = weeks.map((week, i) => {
    const first = week.find((c) => c && dayKeyToLocalDate(c.date).getDate() <= 7)
    if (!first) return ''
    const label = dayKeyToLocalDate(first.date).toLocaleDateString(undefined, { month: 'short' })
    return i === 0 || dayKeyToLocalDate(first.date).getDate() <= 7 ? label : ''
  })
  const activeDays = cells.filter((c) => c.completed > 0).length
  const perfectDays = cells.filter((c) => c.level === 4).length

  return (
    <figure className="grid gap-2">
      <div className="overflow-x-auto pb-1">
        <div
          className="inline-grid gap-1"
          style={{ gridTemplateColumns: `auto repeat(${weeks.length}, 11px)` }}
        >
          <span />
          {monthLabels.map((m, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: columns are positional
            <span key={i} className="h-3 text-[9px] leading-3 text-muted-foreground">
              {m}
            </span>
          ))}
          {[0, 1, 2, 3, 4, 5, 6].map((row) => (
            <div key={row} className="contents">
              <span className="pr-1 text-[9px] leading-[11px] text-muted-foreground">
                {row % 2 === 0 ? ['Mon', '', 'Wed', '', 'Fri', '', 'Sun'][row] : ''}
              </span>
              {weeks.map((week, col) => {
                const cell = week[row]
                return (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: grid cells are positional
                    key={col}
                    className={cn('size-[11px] rounded-[3px]', !cell && 'opacity-0')}
                    style={{ backgroundColor: cell ? LEVEL_COLOR[cell.level] : undefined }}
                    title={
                      cell
                        ? `${dayKeyToLocalDate(cell.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}: ${cell.completed}${cell.due ? ` of ${cell.due}` : ''} done`
                        : undefined
                    }
                  />
                )
              })}
            </div>
          ))}
        </div>
      </div>
      <figcaption className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          {activeDays} active days · {perfectDays} perfect days in the last year
        </span>
        <span className="flex items-center gap-1" aria-hidden>
          Less
          {LEVEL_COLOR.map((c, i) => (
            <span
              key={c}
              className="size-[11px] rounded-[3px]"
              style={{ backgroundColor: c }}
              title={LEVEL_LABEL[i]}
            />
          ))}
          More
        </span>
      </figcaption>
    </figure>
  )
}
