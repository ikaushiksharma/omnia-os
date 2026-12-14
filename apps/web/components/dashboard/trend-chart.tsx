'use client'

import type { ActivityMetric, ActivityPoint } from '@repo/api-client'
import { ChartContainer } from '@repo/ui/components/chart'
import { Skeleton } from '@repo/ui/components/skeleton'
import { cn } from '@repo/ui/lib/utils'
import { Area, AreaChart, CartesianGrid, ReferenceLine, Tooltip, XAxis, YAxis } from 'recharts'
import { CardError, CardHead, DashCard, formatDayLabel, METRICS } from './shared'

export const RANGE_OPTIONS = [7, 30, 90] as const
export type RangeDays = (typeof RANGE_OPTIONS)[number]

function RangeToggle({
  value,
  onChange
}: {
  value: RangeDays
  onChange: (days: RangeDays) => void
}) {
  return (
    <fieldset className="flex min-w-0 items-center gap-0.5 rounded-lg border bg-surface-sunken p-0.5">
      <legend className="sr-only">Time range</legend>
      {RANGE_OPTIONS.map((days) => (
        <button
          key={days}
          type="button"
          onClick={() => onChange(days)}
          aria-pressed={value === days}
          className={cn(
            'rounded-md px-2.5 py-1 font-medium text-xs tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
            value === days
              ? 'bg-card text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          {days}d
        </button>
      ))}
    </fieldset>
  )
}

interface TooltipPayload {
  payload?: ActivityPoint
}

function TrendTooltip({
  active,
  payload,
  metric
}: {
  active?: boolean
  payload?: TooltipPayload[]
  metric: ActivityMetric
}) {
  const point = payload?.[0]?.payload
  if (!active || !point) return null
  const config = METRICS[metric]

  return (
    <div className="rounded-lg border bg-popover px-3 py-2 shadow-md">
      <p className="mb-1 font-medium text-xs">{formatDayLabel(point.date)}</p>
      <p className="flex items-center gap-2 text-xs">
        <span
          className="size-2.5 rounded-[3px]"
          style={{ backgroundColor: config.color }}
          aria-hidden
        />
        <span className="text-muted-foreground">{config.label}</span>
        <span className="ml-auto font-semibold tabular-nums">{config.format(point[metric])}</span>
      </p>
    </div>
  )
}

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
  const gradientId = `trend-fill-${metric}`

  // Roughly six ticks whatever the range, so labels never collide.
  const tickInterval = Math.max(0, Math.ceil(series.length / 6) - 1)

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
        action={<RangeToggle value={range} onChange={onRangeChange} />}
      />

      <div className="flex-1 px-2 pb-4">
        {loading ? (
          <div className="px-3">
            <Skeleton className="h-[260px] w-full rounded-lg" />
          </div>
        ) : error ? (
          <CardError onRetry={() => onRetry?.()} />
        ) : (
          <ChartContainer config={{}} className="aspect-auto h-[260px] w-full">
            {/* Right margin leaves room for the average line's label. */}
            <AreaChart data={series} margin={{ top: 8, right: 34, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={config.color} stopOpacity={0.22} />
                  <stop offset="100%" stopColor={config.color} stopOpacity={0.02} />
                </linearGradient>
              </defs>

              <CartesianGrid
                vertical={false}
                stroke="var(--border)"
                strokeWidth={1}
                strokeDasharray="0"
              />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={10}
                interval={tickInterval}
                tickFormatter={formatDayLabel}
                className="text-xs"
              />
              <YAxis
                width={40}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
                tickMargin={6}
                className="text-xs tabular-nums"
              />
              <Tooltip
                cursor={{ stroke: 'var(--border)', strokeWidth: 1 }}
                content={<TrendTooltip metric={metric} />}
              />
              {average > 0 && (
                <ReferenceLine
                  y={average}
                  stroke="var(--viz-muted)"
                  strokeWidth={1}
                  label={{
                    value: 'avg',
                    position: 'right',
                    fill: 'var(--muted-foreground)',
                    fontSize: 12
                  }}
                />
              )}
              <Area
                isAnimationActive={false}
                type="monotone"
                dataKey={metric}
                stroke={config.color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill={`url(#${gradientId})`}
                activeDot={{
                  r: 4,
                  fill: config.color,
                  stroke: 'var(--viz-surface)',
                  strokeWidth: 2
                }}
              />
            </AreaChart>
          </ChartContainer>
        )}
      </div>
    </DashCard>
  )
}
