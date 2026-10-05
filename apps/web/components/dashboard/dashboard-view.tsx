'use client'

import type { ActivityMetric } from '@repo/api-client'
import { dashboardApi } from '@repo/api-client'
import { PageHeader, pageGutter } from '@repo/ui/components/page-header'
import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { useSession } from '@/lib/auth-client'
import { useToday } from '@/lib/hooks/use-today'
import { ActivityHeatmap } from './activity-heatmap'
import { AgendaCard } from './agenda-card'
import { FocusCard } from './focus-card'
import { HabitsCard } from './habits-card'
import { DashboardHero, useGreeting } from './hero'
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
  const greeting = useGreeting()
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['dashboard', DEFAULT_RANGE, today],
    queryFn: () => dashboardApi.getDashboardData(DEFAULT_RANGE, today ?? undefined),
    enabled: Boolean(today)
  })

  const {
    data: activity,
    isFetching: activityFetching,
    isError: activityIsError,
    refetch: refetchActivity
  } = useQuery({
    queryKey: ['dashboard-activity', range],
    queryFn: () => dashboardApi.getActivity(range),
    enabled: range !== DEFAULT_RANGE,
    staleTime: 60_000
  })

  const {
    data: briefing,
    isLoading: briefingLoading,
    isError: briefingError,
    refetch: refetchBriefing
  } = useQuery({
    queryKey: ['briefing', new Date().toDateString()],
    queryFn: dashboardApi.getBriefing,
    staleTime: 5 * 60_000
  })

  const series = range === DEFAULT_RANGE ? (data?.series ?? []) : (activity?.series ?? [])
  const trends = range === DEFAULT_RANGE ? data?.trends : activity?.trends
  const seriesLoading = range === DEFAULT_RANGE ? isLoading : activityFetching && !activity

  // Only treat a failure as an error while there is nothing cached to show.
  const error = isError && !data
  const retry = () => void refetch()
  const seriesError = range === DEFAULT_RANGE ? error : activityIsError && !activity
  const retrySeries = range === DEFAULT_RANGE ? retry : () => void refetchActivity()

  const periodLabel = `previous ${range} days`

  return (
    <div className="mx-auto w-full max-w-[1600px] pb-10">
      <PageHeader
        title={
          greeting ? (
            `${greeting.greeting}, ${firstName}`
          ) : (
            <>
              <span className="sr-only">Dashboard</span>
              <span
                aria-hidden
                className="inline-block h-7 w-56 max-w-full animate-pulse rounded-md bg-muted align-middle"
              />
            </>
          )
        }
        description={greeting?.dateLabel ?? '\u00a0'}
      />

      <div className={`flex flex-col gap-4 ${pageGutter}`}>
        <DashboardHero
          data={data}
          briefing={briefing}
          briefingLoading={briefingLoading}
          briefingError={briefingError && !briefing}
          onRetryBriefing={() => void refetchBriefing()}
          loading={isLoading || !today}
          error={error}
          onRetry={retry}
        />

        <MetricTiles
          series={series}
          trends={trends}
          selected={metric}
          onSelect={setMetric}
          periodLabel={periodLabel}
          loading={seriesLoading}
          error={seriesError}
        />

        <div className="grid gap-4 xl:grid-cols-3">
          <div className="flex min-w-0 flex-col gap-4 xl:col-span-2">
            <TrendChart
              series={series}
              metric={metric}
              range={range}
              onRangeChange={setRange}
              loading={seriesLoading}
              error={seriesError}
              onRetry={retrySeries}
            />
            <ActivityHeatmap
              days={data?.heatmap ?? []}
              loading={isLoading || !today}
              error={error}
              onRetry={retry}
            />
          </div>

          <AgendaCard
            agenda={data?.agenda ?? []}
            loading={isLoading || !today}
            error={error}
            onRetry={retry}
          />
        </div>

        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
          <FocusCard data={data} loading={isLoading || !today} error={error} onRetry={retry} />
          <HabitsCard
            habits={data?.habits}
            loading={isLoading || !today}
            error={error}
            onRetry={retry}
          />
          <TasksCard data={data} loading={isLoading || !today} error={error} onRetry={retry} />
        </div>

        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
          <ProjectsCard
            projects={data?.projects ?? []}
            loading={isLoading || !today}
            error={error}
            onRetry={retry}
          />
          <NotesCard
            notes={data?.notes}
            loading={isLoading || !today}
            error={error}
            onRetry={retry}
          />
          <LibraryCard data={data} loading={isLoading || !today} error={error} onRetry={retry} />
        </div>
      </div>
    </div>
  )
}
