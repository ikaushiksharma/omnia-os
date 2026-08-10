'use client'

import type { ActivityMetric, ActivityPoint, ActivityTrends } from '@repo/api-client'
import { Skeleton } from '@repo/ui/components/skeleton'
import { cn } from '@repo/ui/lib/utils'
import { DeltaPill, METRIC_ORDER, METRICS, Sparkline } from './shared'

/**
 * The KPI row doubles as the trend chart's series picker — one row of tiles
 * instead of a row of tiles plus a separate control.
 */
export function MetricTiles({
  series,
  trends,
  selected,
  onSelect,
  periodLabel,
  loading
}: {
  series: ActivityPoint[]
  trends?: ActivityTrends
  selected: ActivityMetric
  onSelect: (metric: ActivityMetric) => void
  periodLabel: string
  loading: boolean
}) {
  return (
    <fieldset className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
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
              'group relative flex flex-col gap-3 overflow-hidden rounded-2xl border p-4 text-left',
              'bg-card shadow-sm backdrop-blur-xl transition-all duration-300',
              isSelected ? 'border-transparent shadow-md' : 'border-glass-border hover:shadow-md'
            )}
            // The selected ring wears the series colour, so the tile and the
            // chart below it are unmistakably the same thing.
            style={isSelected ? { boxShadow: `0 0 0 2px ${metric.color}` } : undefined}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-muted-foreground text-xs">
                <span
                  className="size-2.5 shrink-0 rounded-[3px]"
                  style={{ backgroundColor: metric.color }}
                  aria-hidden
                />
                {metric.label}
              </span>
              <Icon className="size-3.5 text-muted-foreground/60" />
            </div>

            <div className="flex items-baseline gap-2">
              {loading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <span className="font-semibold text-2xl leading-none">
                  {metric.format(trend?.current ?? 0)}
                </span>
              )}
              {!loading && trend && (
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
