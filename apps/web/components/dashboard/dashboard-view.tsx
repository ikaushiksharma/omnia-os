'use client'

import type { ActivityMetric } from '@repo/api-client'
import { dashboardApi } from '@repo/api-client'
import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { useSession } from '@/lib/auth-client'
import { useToday } from '@/lib/hooks/use-today'
import { ActivityHeatmap } from './activity-heatmap'
import { AgendaCard } from './agenda-card'
import { FocusCard } from './focus-card'
import { HabitsCard } from './habits-card'
import { DashboardHero } from './hero'
import { LibraryCard } from './library-card'
import { MetricTiles } from './metric-tiles'
import { NotesCard } from './notes-card'
import { ProjectsCard } from './projects-card'
import { TasksCard } from './tasks-card'
import { type RangeDays, TrendChart } from './trend-chart'

const DEFAULT_RANGE: RangeDays = 30

export function DashboardView() {
  const { data: session } = useSession()
  const firstName = useMemo(
    () => session?.user?.name?.split(' ')[0] ?? 'there',
    [session?.user?.name]
  )

  const [range, setRange] = useState<RangeDays>(DEFAULT_RANGE)
  const [metric, setMetric] = useState<ActivityMetric>('tasksCompleted')

  // The full payload is fetched once at the default range; changing the range
  // only refetches the series slice, so the rest of the page never flickers.
  // `today` keys the payload so a cached yesterday's habits never show as today's.
  const today = useToday()
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard', DEFAULT_RANGE, today],
    queryFn: () => dashboardApi.getDashboardData(DEFAULT_RANGE, today ?? undefined),
    enabled: Boolean(today)
  })

  const { data: activity, isFetching: activityFetching } = useQuery({
    queryKey: ['dashboard-activity', range],
    queryFn: () => dashboardApi.getActivity(range),
    enabled: range !== DEFAULT_RANGE,
    staleTime: 60_000
  })

  const { data: briefing, isLoading: briefingLoading } = useQuery({
    queryKey: ['briefing', new Date().toDateString()],
    queryFn: dashboardApi.getBriefing,
    staleTime: 5 * 60_000
  })

  const series = range === DEFAULT_RANGE ? (data?.series ?? []) : (activity?.series ?? [])
  const trends = range === DEFAULT_RANGE ? data?.trends : activity?.trends
  const seriesLoading = range === DEFAULT_RANGE ? isLoading : activityFetching && !activity

  const periodLabel = `previous ${range} days`

  return (
    <div className="mx-auto flex max-w-[1600px] flex-col gap-5 p-4 sm:p-6 lg:p-8">
      <DashboardHero
        firstName={firstName}
        data={data}
        briefing={briefing}
        briefingLoading={briefingLoading}
        loading={isLoading}
      />

      <MetricTiles
        series={series}
        trends={trends}
        selected={metric}
        onSelect={setMetric}
        periodLabel={periodLabel}
        loading={seriesLoading}
      />

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="flex flex-col gap-5 xl:col-span-2">
          <TrendChart
            series={series}
            metric={metric}
            range={range}
            onRangeChange={setRange}
            loading={seriesLoading}
          />
          <ActivityHeatmap days={data?.heatmap ?? []} loading={isLoading} />
        </div>

        <AgendaCard agenda={data?.agenda ?? []} loading={isLoading} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
        <FocusCard data={data} loading={isLoading} />
        <HabitsCard habits={data?.habits} loading={isLoading || !today} />
        <TasksCard data={data} loading={isLoading} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
        <ProjectsCard projects={data?.projects ?? []} loading={isLoading} />
        <NotesCard notes={data?.notes} loading={isLoading} />
        <LibraryCard data={data} loading={isLoading} />
      </div>
    </div>
  )
}
