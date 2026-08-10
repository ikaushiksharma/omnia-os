'use client'

import type { HeatmapDay } from '@repo/api-client'
import { Skeleton } from '@repo/ui/components/skeleton'
import { CalendarRange } from 'lucide-react'
import { useMemo, useState } from 'react'
import { CardHead, DashCard, formatDayLabel, formatMinutes } from './shared'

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

export function ActivityHeatmap({ days, loading }: { days: HeatmapDay[]; loading: boolean }) {
  const [hovered, setHovered] = useState<HeatmapDay | null>(null)

  const { weeks, monthLabels, total, activeDays } = useMemo(() => {
    const first = days[0]
    if (!first) return { weeks: [], monthLabels: [], total: 0, activeDays: 0 }

    const padded: (HeatmapDay | null)[] = [
      ...Array<null>(weekdayIndex(parseDate(first.date))).fill(null),
      ...days
    ]

    const grouped: (HeatmapDay | null)[][] = []
    for (let i = 0; i < padded.length; i += 7) grouped.push(padded.slice(i, i + 7))

    const labels: { index: number; label: string }[] = []
    let lastMonth = -1
    grouped.forEach((week, index) => {
      const firstReal = week.find(Boolean)
      if (!firstReal) return
      const date = parseDate(firstReal.date)
      if (date.getMonth() !== lastMonth) {
        lastMonth = date.getMonth()
        labels.push({ index, label: date.toLocaleDateString(undefined, { month: 'short' }) })
      }
    })

    return {
      weeks: grouped,
      monthLabels: labels,
      total: days.reduce((sum, day) => sum + day.count, 0),
      activeDays: days.filter((day) => day.count > 0).length
    }
  }, [days])

  return (
    <DashCard>
      <CardHead
        title="Activity"
        description={`${activeDays} active days · ${total} actions in the last ${days.length} days`}
        icon={CalendarRange}
        action={
          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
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
          <Skeleton className="h-[132px] w-full rounded-xl" />
        ) : (
          <div className="relative">
            {/* Hover readout sits in a fixed slot so cells never shift under the cursor. */}
            <div className="mb-2 flex h-8 items-center">
              {hovered ? (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
                  <span className="font-medium">{formatDayLabel(hovered.date)}</span>
                  <span className="text-muted-foreground">
                    {hovered.breakdown.tasks} tasks · {hovered.breakdown.habits} habits ·{' '}
                    {hovered.breakdown.notes} notes ·{' '}
                    {formatMinutes(hovered.breakdown.focusMinutes)} focus
                  </span>
                </div>
              ) : (
                <span className="text-muted-foreground text-xs">
                  Hover a day to see what happened.
                </span>
              )}
            </div>

            <div className="overflow-x-auto pb-1">
              <div className="flex min-w-max gap-1.5">
                <div className="flex w-7 shrink-0 flex-col gap-[3px] pt-[18px]">
                  {WEEKDAY_LABELS.map((label, index) => (
                    <span
                      // biome-ignore lint/suspicious/noArrayIndexKey: fixed weekday row order
                      key={index}
                      className="h-3 text-[9px] text-muted-foreground leading-3"
                    >
                      {label}
                    </span>
                  ))}
                </div>

                <div className="flex flex-col gap-1">
                  <div className="relative h-3.5">
                    {monthLabels.map(({ index, label }) => (
                      <span
                        key={`${label}-${index}`}
                        className="absolute text-[10px] text-muted-foreground"
                        style={{ left: `${index * 15}px` }}
                      >
                        {label}
                      </span>
                    ))}
                  </div>

                  <div className="flex gap-[3px]">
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
                                className="size-3 rounded-[3px] opacity-0"
                              />
                            )
                          }
                          return (
                            <button
                              key={day.date}
                              type="button"
                              onMouseEnter={() => setHovered(day)}
                              onFocus={() => setHovered(day)}
                              onMouseLeave={() => setHovered(null)}
                              onBlur={() => setHovered(null)}
                              title={`${formatDayLabel(day.date)} — ${day.count} actions`}
                              aria-label={`${day.date}: ${day.count} actions`}
                              className="size-3 rounded-[3px] outline-none ring-offset-1 ring-offset-transparent transition-transform duration-150 hover:scale-125 focus-visible:ring-2 focus-visible:ring-primary"
                              style={{ backgroundColor: LEVEL_COLORS[day.level] }}
                            />
                          )
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashCard>
  )
}
