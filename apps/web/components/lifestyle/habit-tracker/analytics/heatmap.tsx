'use client'

import type { HabitAnalyticsOverview } from '@repo/api-client'
import { dayKeyToLocalDate, weekdayOf } from '@repo/core'
import { cn } from '@repo/ui/lib/utils'
import { type KeyboardEvent, useRef, useState } from 'react'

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
 * scheduled habits that were done, relative, so 2 of 2 reads the same as 8 of 8.
 */
type Cell = HabitAnalyticsOverview['heatmap'][number]

function describe(cell: Cell) {
  const date = dayKeyToLocalDate(cell.date).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  })
  return `${date}: ${cell.completed}${cell.due ? ` of ${cell.due}` : ''} done`
}

/**
 * One tab stop for the whole grid (roving tabindex): arrow keys move between days, and the
 * focused or tapped day is read out below, so it works without hover.
 */
export function Heatmap({ cells }: { cells: HabitAnalyticsOverview['heatmap'] }) {
  const [active, setActive] = useState<number | null>(null)
  const gridRef = useRef<HTMLDivElement>(null)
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
  const current = active ?? padded.length - 1
  const activeCell = active != null ? padded[active] : null

  const move = (to: number) => {
    if (to < lead || to >= padded.length) return
    setActive(to)
    gridRef.current?.querySelector<HTMLElement>(`[data-index="${to}"]`)?.focus()
  }
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }[e.key]
    if (step == null && e.key !== 'Home' && e.key !== 'End') return
    e.preventDefault()
    if (e.key === 'Home') move(lead)
    else if (e.key === 'End') move(padded.length - 1)
    else if (step != null) move(current + step)
  }

  return (
    <figure className="grid gap-2">
      <div className="overflow-x-auto pb-1">
        {/* biome-ignore lint/a11y/useSemanticElements: a fieldset can't be a CSS grid container reliably */}
        <div
          ref={gridRef}
          role="group"
          aria-label="Daily completion over the last year. Use arrow keys to move between days"
          onKeyDown={onKeyDown}
          className="inline-grid gap-1"
          style={{ gridTemplateColumns: `auto repeat(${weeks.length}, 12px)` }}
        >
          <span />
          {monthLabels.map((m, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: columns are positional
            <span key={i} className="h-4 text-xs leading-4 whitespace-nowrap text-muted-foreground">
              {m}
            </span>
          ))}
          {[0, 1, 2, 3, 4, 5, 6].map((row) => (
            <div key={row} className="contents">
              <span className="pr-1.5 text-xs leading-3 text-muted-foreground">
                {row % 2 === 0 ? ['Mon', '', 'Wed', '', 'Fri', '', 'Sun'][row] : ''}
              </span>
              {weeks.map((week, col) => {
                const cell = week[row]
                const index = col * 7 + row
                if (!cell)
                  // biome-ignore lint/suspicious/noArrayIndexKey: grid cells are positional
                  return <span key={col} className="size-3" />
                return (
                  <button
                    // biome-ignore lint/suspicious/noArrayIndexKey: grid cells are positional
                    key={col}
                    type="button"
                    data-index={index}
                    tabIndex={index === current ? 0 : -1}
                    aria-label={describe(cell)}
                    title={describe(cell)}
                    onClick={() => setActive(index)}
                    onFocus={() => setActive(index)}
                    className={cn(
                      'size-3 rounded-[3px] outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      index === active && 'ring-2 ring-foreground/60'
                    )}
                    style={{ backgroundColor: LEVEL_COLOR[cell.level] }}
                  />
                )
              })}
            </div>
          ))}
        </div>
      </div>
      <figcaption className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span aria-live="polite" className="tabular-nums">
          {activeCell
            ? describe(activeCell)
            : `${activeDays} active days · ${perfectDays} perfect days in the last year`}
        </span>
        <span className="flex items-center gap-1" aria-hidden>
          Less
          {LEVEL_COLOR.map((c, i) => (
            <span
              key={c}
              className="size-3 rounded-[3px]"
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
