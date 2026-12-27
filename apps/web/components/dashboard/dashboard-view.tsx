'use client'

import { dashboardApi } from '@repo/api-client'
import { PageHeader, pageGutter } from '@repo/ui/components/page-header'
import { Skeleton } from '@repo/ui/components/skeleton'
import { cn } from '@repo/ui/lib/utils'
import { useQuery } from '@tanstack/react-query'
import dynamic from 'next/dynamic'
import type { ReactNode } from 'react'
import { useSession } from '@/lib/auth-client'
import { useStored } from '@/lib/hooks/use-stored'
import { useToday } from '@/lib/hooks/use-today'
import { ActivityHeatmap } from './activity-heatmap'
import { Briefing } from './briefing'
import { CustomizeSheet } from './customize-sheet'
import { FocusCard } from './focus-card'
import { HabitsCard } from './habits-card'
import { cardsIn, DEFAULT_LAYOUT } from './home-layout'
import { LibraryCard } from './library-card'
import { NotesCard } from './notes-card'
import { ProjectsCard } from './projects-card'
import { TasksCard } from './tasks-card'
import { TodayCard } from './today-card'

// The chart library is the heaviest code on Home, so it loads after everything else.
const Trends = dynamic(() => import('./trends').then((m) => m.Trends), {
  ssr: false,
  loading: () => <Skeleton className="h-[30rem] rounded-2xl" />
})

const RANGE_DAYS = 30

function greetingFor(hour: number) {
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export function DashboardView() {
  const { data: session } = useSession()
  // Null until the browser takes over: the server's date and hour are not the user's.
  const today = useToday()
  const [layout, setLayout] = useStored(`omnia:home:${session?.user.id}`, DEFAULT_LAYOUT)
  const { data, isError, refetch } = useQuery({
    queryKey: ['dashboard', RANGE_DAYS, today],
    queryFn: () => dashboardApi.getDashboardData(RANGE_DAYS, today ?? undefined),
    enabled: today !== null
  })

  const state = { loading: !data && !isError, error: isError && !data, onRetry: () => refetch() }
  const cards: Record<string, ReactNode> = {
    today: <TodayCard events={data?.events ?? []} />,
    trends: <Trends data={data} today={today} {...state} />,
    activity: <ActivityHeatmap days={data?.heatmap ?? []} streak={data?.streak} {...state} />,
    projects: <ProjectsCard projects={data?.projects ?? []} {...state} />,
    notes: <NotesCard notes={data?.notes} {...state} />,
    habits: <HabitsCard habits={data?.habits} {...state} />,
    focus: <FocusCard data={data} {...state} />,
    tasks: <TasksCard />,
    library: <LibraryCard data={data} {...state} />
  }
  const now = new Date()
  const firstName = session?.user?.name?.split(' ')[0]

  // On small screens the columns dissolve into one list that takes turns between them.
  const column = (name: 'main' | 'side') =>
    cardsIn(name, layout).map((card, index) => {
      if (layout.hidden.includes(card.id)) return null
      return (
        <div
          key={card.id}
          style={{ order: index * 2 + (name === 'side' ? 1 : 0) }}
          className={cn('min-w-0', name === 'main' && !card.half && 'xl:col-span-2')}
        >
          {cards[card.id]}
        </div>
      )
    })

  return (
    <div className="mx-auto w-full max-w-[1600px] pb-10">
      <PageHeader
        title={
          today ? (
            `${greetingFor(now.getHours())}${firstName ? `, ${firstName}` : ''}`
          ) : (
            <span className="inline-block h-8 w-56 max-w-full rounded-md bg-muted align-middle">
              <span className="sr-only">Home</span>
            </span>
          )
        }
        description={
          today
            ? now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
            : '\u00a0'
        }
        actions={<CustomizeSheet layout={layout} onChange={setLayout} />}
      />
      <div className={cn('space-y-4', pageGutter)}>
        <Briefing today={today} />
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="contents items-start gap-4 xl:grid xl:grid-cols-2">{column('main')}</div>
          <div className="contents gap-4 xl:grid">{column('side')}</div>
        </div>
      </div>
    </div>
  )
}
