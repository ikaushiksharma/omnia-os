'use client'

import { type ActivityMetric, type DashboardData, dashboardApi } from '@repo/api-client'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { MetricTiles } from './metric-tiles'
import { type RangeDays, TrendChart } from './trend-chart'

/** The range Home's own payload already covers. */
const DEFAULT_RANGE: RangeDays = 30

/** Totals per metric. Picking one plots it; another range only fetches the numbers for it. */
export function Trends({
  data,
  today,
  loading,
  error,
  onRetry
}: {
  data?: DashboardData
  today: string | null
  loading: boolean
  error: boolean
  onRetry: () => void
}) {
  const [range, setRange] = useState<RangeDays>(DEFAULT_RANGE)
  const [metric, setMetric] = useState<ActivityMetric>('tasksCompleted')
  const isDefault = range === DEFAULT_RANGE
  const activity = useQuery({
    queryKey: ['dashboard', 'activity', range, today],
    queryFn: () => dashboardApi.getActivity(range, today as string),
    enabled: !isDefault && today !== null
  })

  const source = isDefault ? data : activity.data
  const series = source?.series ?? []
  const state = {
    series,
    loading: isDefault ? loading : activity.isPending,
    error: isDefault ? error : activity.isError && !activity.data
  }

  return (
    <div className="space-y-4">
      <MetricTiles
        {...state}
        trends={source?.trends}
        selected={metric}
        onSelect={setMetric}
        periodLabel={`previous ${range} days`}
      />
      <TrendChart
        {...state}
        metric={metric}
        range={range}
        onRangeChange={setRange}
        onRetry={isDefault ? onRetry : () => activity.refetch()}
      />
    </div>
  )
}
