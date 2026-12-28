'use client'

import type { ActivityMetric, ActivityPoint, ActivityTrends } from '@repo/api-client'
import { Skeleton } from '@repo/ui/components/skeleton'
import { cn } from '@repo/ui/lib/utils'
import { RollingNumber } from '../rolling-number'
import { DeltaPill, METRIC_ORDER, METRICS, Sparkline } from './shared'

/**
 * The KPI row doubles as the trend chart's series picker: one row of tiles
 * instead of a row of tiles plus a separate control.
 */
export function MetricTiles({
  series,
  trends,
  selected,
  onSelect,
  periodLabel,
  loading,
  error = false
}: {
  series: ActivityPoint[]
  trends?: ActivityTrends
  selected: ActivityMetric
  onSelect: (metric: ActivityMetric) => void
  periodLabel: string
  loading: boolean
  error?: boolean
}) {
  return (
    <fieldset className="grid min-w-0 grid-cols-2 gap-3 xl:grid-cols-4">
      <legend className="sr-only">Pick a metric to plot</legend>
      {METRIC_ORDER.map((key) => {
        const metric = METRICS[key]
        const trend = trends?.[key]
        const values = series.map((point) => point[key])
        const isSelected = selected === key
        const Icon = metric.icon

        return (
          <button
            key={key}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelect(key)}
            className={cn(
              'group relative flex min-w-0 flex-col gap-4 overflow-hidden rounded-2xl border bg-card p-4 text-left sm:p-5',
              'outline-none transition-[border-color,background-color,box-shadow] duration-150 focus-visible:ring-2 focus-visible:ring-ring',
              isSelected ? 'border-transparent' : 'hover:bg-muted/50'
            )}
            // The selected ring wears the series colour, so the tile and the
            // chart below it are unmistakably the same thing.
            style={
              isSelected
                ? {
                    boxShadow: `inset 0 0 0 1.5px ${metric.color}`,
                    backgroundColor: `color-mix(in srgb, ${metric.color} 7%, var(--card))`
                  }
                : undefined
            }
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2 text-muted-foreground text-xs">
                <span
                  className="size-2.5 shrink-0 rounded-[3px]"
                  style={{ backgroundColor: metric.color }}
                  aria-hidden
                />
                <span className="truncate">{metric.label}</span>
              </span>
              <Icon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
            </div>

            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              {loading ? (
                <Skeleton className="h-8 w-20" />
              ) : error ? (
                <span className="text-muted-foreground text-sm">Unavailable</span>
              ) : (
                <span className="font-semibold text-2xl leading-none tracking-tight tabular-nums sm:text-3xl">
                  {/* Focus time reads as hours and minutes, so it isn't one number to roll. */}
                  {key === 'focusMinutes' ? (
                    metric.format(trend?.current ?? 0)
                  ) : (
                    <RollingNumber value={trend?.current ?? 0} intro />
                  )}
                </span>
              )}
              {!loading && !error && trend && (
                <DeltaPill
                  percent={trend.deltaPercent}
                  upIsGood={metric.upIsGood}
                  periodLabel={periodLabel}
                />
              )}
            </div>

            {loading ? (
              <Skeleton className="h-7 w-full" />
            ) : (
              <Sparkline values={values} color={metric.color} />
            )}
          </button>
        )
      })}
    </fieldset>
  )
}
