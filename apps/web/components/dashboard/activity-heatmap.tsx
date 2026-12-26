'use client'

import type { DashboardData, HeatmapDay } from '@repo/api-client'
import { Skeleton } from '@repo/ui/components/skeleton'
import { CalendarRange } from 'lucide-react'
import { type KeyboardEvent, useMemo, useRef, useState } from 'react'
import { monthLabels, scrollToNewest } from '@/lib/heatmap'
import { CardError, CardHead, DashCard, formatDayLabel, formatMinutes } from './shared'

const LEVEL_COLORS = [
  'var(--viz-seq-0)',
  'var(--viz-seq-1)',
  'var(--viz-seq-2)',
  'var(--viz-seq-3)',
  'var(--viz-seq-4)'
]

const WEEKDAY_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', 'Sun']

function parseDate(isoDate: string) {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(year ?? 2000, (month ?? 1) - 1, day ?? 1)
}

/** Monday-indexed weekday (0 = Monday) so the grid reads like a calendar. */
function weekdayIndex(date: Date) {
  return (date.getDay() + 6) % 7
}

function longDate(isoDate: string) {
  return parseDate(isoDate).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  })
}

function plural(count: number, noun: string) {
  return `${count} ${noun}${count === 1 ? '' : 's'}`
}

function dayLabel(day: HeatmapDay) {
  const { tasks, habits, notes, focusMinutes } = day.breakdown
  return `${longDate(day.date)}: ${plural(day.count, 'action')}. ${plural(tasks, 'task')}, ${plural(habits, 'habit')}, ${plural(notes, 'note')}, ${formatMinutes(focusMinutes)} focus`
}

/** Arrow keys move through the grid: up/down by a day, left/right by a week. */
const KEY_STEP: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }

export function ActivityHeatmap({
  days,
  streak,
  loading,
  error,
  onRetry
}: {
  days: HeatmapDay[]
  streak?: DashboardData['streak']
  loading: boolean
  error: boolean
  onRetry: () => void
}) {
  const [hovered, setHovered] = useState<HeatmapDay | null>(null)
  // One tab stop for the whole grid (roving tabindex), starting on the latest day.
  const [activeDate, setActiveDate] = useState<string | null>(null)
  const gridRef = useRef<HTMLFieldSetElement>(null)
  const currentDate = activeDate ?? days[days.length - 1]?.date

  const onGridKeyDown = (event: KeyboardEvent<HTMLFieldSetElement>) => {
    const step =
      KEY_STEP[event.key] ??
      (event.key === 'Home' ? -Infinity : event.key === 'End' ? Infinity : undefined)
    if (step === undefined) return
    event.preventDefault()
    const index = days.findIndex((day) => day.date === currentDate)
    const nextIndex = Math.min(days.length - 1, Math.max(0, index + step))
    const next = days[nextIndex]
    if (!next) return
    setActiveDate(next.date)
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${next.date}"]`)?.focus()
  }

  const { weeks, months, activeDays } = useMemo(() => {
    const first = days[0]
    if (!first) return { weeks: [], months: [], activeDays: 0 }

    const padded: (HeatmapDay | null)[] = [
      ...Array<null>(weekdayIndex(parseDate(first.date))).fill(null),
      ...days
    ]

    const grouped: (HeatmapDay | null)[][] = []
    for (let i = 0; i < padded.length; i += 7) grouped.push(padded.slice(i, i + 7))

    return {
      weeks: grouped,
      months: monthLabels(grouped),
      activeDays: days.filter((day) => day.count > 0).length
    }
  }, [days])

  // Weeks share the card's width, and scroll only when they would get too small to tap.
  const columns = { gridTemplateColumns: `repeat(${weeks.length}, minmax(12px, 1fr))` }

  return (
    <DashCard>
      <CardHead
        title="Activity"
        description={
          loading
            ? 'Loading activity…'
            : error
              ? 'Activity unavailable'
              : `${streak?.current ?? 0} day streak, best ${streak?.best ?? 0} · ${activeDays} active days`
        }
        icon={CalendarRange}
        action={
          <div className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
            <span>Less</span>
            {LEVEL_COLORS.map((color) => (
              <span
                key={color}
                className="size-2.5 rounded-[3px]"
                style={{ backgroundColor: color }}
                aria-hidden
              />
            ))}
            <span>More</span>
          </div>
        }
      />

      <div className="px-5 pb-5">
        {loading ? (
          <Skeleton className="h-[132px] w-full rounded-lg" />
        ) : error ? (
          <CardError onRetry={onRetry} />
        ) : (
          <div className="relative">
            {/* Readout sits in a fixed slot so cells never shift under the cursor. */}
            <div className="mb-2 flex min-h-8 items-center" aria-hidden>
              {hovered ? (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs tabular-nums">
                  <span className="font-medium">{formatDayLabel(hovered.date)}</span>
                  <span className="text-muted-foreground">
                    {hovered.breakdown.tasks} tasks · {hovered.breakdown.habits} habits ·{' '}
                    {hovered.breakdown.notes} notes ·{' '}
                    {formatMinutes(hovered.breakdown.focusMinutes)} focus
                  </span>
                </div>
              ) : (
                <span className="text-muted-foreground text-xs">
                  Hover or focus a day to see what happened.
                </span>
              )}
            </div>

            <div ref={scrollToNewest} className="overflow-x-auto pb-1">
              <div className="flex gap-1.5">
                <div
                  className="sticky left-0 z-10 grid w-9 shrink-0 grid-rows-7 gap-[3px] bg-card pt-[22px]"
                  aria-hidden
                >
                  {WEEKDAY_LABELS.map((label, index) => (
                    <span
                      // biome-ignore lint/suspicious/noArrayIndexKey: fixed weekday row order
                      key={index}
                      className="flex items-center text-xs text-muted-foreground leading-3"
                    >
                      {label}
                    </span>
                  ))}
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="grid h-[18px] gap-[3px]" style={columns} aria-hidden>
                    {months.map(({ week, label }) => (
                      <span
                        key={week}
                        className="row-start-1 text-xs whitespace-nowrap text-muted-foreground leading-4"
                        style={{ gridColumn: `${week + 1} / span 3` }}
                      >
                        {label}
                      </span>
                    ))}
                  </div>

                  <fieldset
                    ref={gridRef}
                    className="m-0 grid gap-[3px] border-0 p-0"
                    style={columns}
                    onKeyDown={onGridKeyDown}
                  >
                    <legend className="sr-only">
                      Daily activity. Use arrow keys to move between days.
                    </legend>
                    {weeks.map((week, weekIndex) => (
                      <div
                        // biome-ignore lint/suspicious/noArrayIndexKey: weeks are positional
                        key={weekIndex}
                        className="flex flex-col gap-[3px]"
                      >
                        {Array.from({ length: 7 }, (_, dayIndex) => {
                          const day = week[dayIndex]
                          if (!day) {
                            return (
                              <span
                                // biome-ignore lint/suspicious/noArrayIndexKey: padding cells
                                key={dayIndex}
                                className="aspect-square rounded-[3px]"
                              />
                            )
                          }
                          return (
                            <button
                              key={day.date}
                              type="button"
                              data-date={day.date}
                              tabIndex={day.date === currentDate ? 0 : -1}
                              onMouseEnter={() => setHovered(day)}
                              onFocus={() => {
                                setHovered(day)
                                setActiveDate(day.date)
                              }}
                              onMouseLeave={() => setHovered(null)}
                              onBlur={() => setHovered(null)}
                              aria-label={dayLabel(day)}
                              className="aspect-square rounded-[3px] outline-none transition-transform duration-150 hover:scale-125 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-card motion-reduce:hover:scale-100"
                              style={{ backgroundColor: LEVEL_COLORS[day.level] }}
                            />
                          )
                        })}
                      </div>
                    ))}
                  </fieldset>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashCard>
  )
}
