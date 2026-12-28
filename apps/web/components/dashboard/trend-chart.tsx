'use client'

import type { ActivityMetric, ActivityPoint } from '@repo/api-client'
import { Segmented } from '@repo/ui/components/segmented'
import { Skeleton } from '@repo/ui/components/skeleton'
import { AreaTrend } from './area-trend'
import { CardError, CardHead, DashCard, METRICS } from './shared'

export const RANGE_OPTIONS = [7, 30, 90] as const
export type RangeDays = (typeof RANGE_OPTIONS)[number]
const RANGES = RANGE_OPTIONS.map((days) => ({ value: days, label: `${days}d` }))

export function TrendChart({
  series,
  metric,
  range,
  onRangeChange,
  loading,
  error = false,
  onRetry
}: {
  series: ActivityPoint[]
  metric: ActivityMetric
  range: RangeDays
  onRangeChange: (days: RangeDays) => void
  loading: boolean
  error?: boolean
  onRetry?: () => void
}) {
  const config = METRICS[metric]
  const values = series.map((point) => point[metric])
  const total = values.reduce((sum, value) => sum + value, 0)
  const average = values.length ? total / values.length : 0
  const best = values.length ? Math.max(...values) : 0

  return (
    <DashCard className="min-h-[360px]">
      <CardHead
        title={config.label}
        description={
          error
            ? `Daily total over the last ${range} days`
            : `Daily total over the last ${range} days · avg ${config.format(Math.round(average))} · best ${config.format(best)}`
        }
        icon={config.icon}
        action={
          <Segmented label="Time range" options={RANGES} value={range} onChange={onRangeChange} />
        }
      />

      <div className="flex-1 px-2 pb-4">
        {loading ? (
          <div className="px-3">
            <Skeleton className="h-[260px] w-full rounded-lg" />
          </div>
        ) : error ? (
          <CardError onRetry={() => onRetry?.()} />
        ) : (
          <AreaTrend
            points={series.map((point) => ({ date: point.date, value: point[metric] }))}
            color={config.color}
            label={`${config.label} per day`}
            average={average}
            tooltip={(i) => (
              <p className="flex items-center gap-2">
                <span
                  className="size-2.5 rounded-[3px]"
                  style={{ backgroundColor: config.color }}
                  aria-hidden
                />
                <span className="text-muted-foreground">{config.label}</span>
                <span className="ml-auto font-semibold">{config.format(values[i] ?? 0)}</span>
              </p>
            )}
          />
        )}
      </div>
    </DashCard>
  )
}
