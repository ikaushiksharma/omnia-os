'use client'

import { type HabitLog, habitsApi } from '@repo/api-client'
import {
  addMonthsKey,
  type DayKey,
  dayKeyToLocalDate,
  endOfMonthKey,
  HABIT_TIME_OF_DAY_LABELS,
  nextMilestone,
  startOfMonthKey,
  WEEKDAY_SHORT
} from '@repo/core'
import { Button } from '@repo/ui/components/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@repo/ui/components/dropdown-menu'
import { pageGutter } from '@repo/ui/components/page-header'
import { Skeleton } from '@repo/ui/components/skeleton'
import { EmptyState } from '@repo/ui/components/state'
import { cn } from '@repo/ui/lib/utils'
import { useQuery } from '@tanstack/react-query'
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  BarChart3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Flame,
  MoreHorizontal,
  NotebookPen,
  Pencil,
  Target,
  Trash2,
  Trophy
} from 'lucide-react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import { CardHead, DashCard } from '@/components/dashboard/shared'
import { useToday } from '@/lib/hooks/use-today'
import { AmountChart } from './amount-chart'
import { DeleteHabitDialog } from './delete-habit-dialog'
import { dayLabel, formatAmount, formatRate, frequencyLabel, OUTCOME_META } from './habit-display'
import { HabitIcon } from './habit-icon'
import { habitKeys } from './habits-keys'
import { MonthCalendar } from './month-calendar'
import { LoadError } from './today-list'
import { useArchiveHabit } from './use-habit-actions'
import { useLogsRange } from './use-habit-queries'

const HabitSheet = dynamic(() => import('./habit-sheet').then((m) => m.HabitSheet), {
  loading: () => null
})

function Stat({
  icon: Icon,
  label,
  value,
  sub
}: {
  icon: React.ElementType
  label: string
  value: React.ReactNode
  sub?: string
}) {
  return (
    <DashCard className="gap-1 p-4">
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="size-3.5" aria-hidden /> {label}
      </p>
      <p className="font-semibold text-2xl tabular-nums">{value}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </DashCard>
  )
}

export function HabitDetailView({ habitId }: { habitId: string }) {
  const today = useToday()
  const router = useRouter()
  const [month, setMonth] = useState<DayKey | null>(null)
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const { archive, unarchive } = useArchiveHabit()

  const monthStart = startOfMonthKey(month ?? today ?? '2000-01-01')
  const monthEnd = endOfMonthKey(monthStart)
  const stats = useQuery({
    queryKey: habitKeys.stats(habitId, monthStart, monthEnd, today ?? ''),
    queryFn: () => habitsApi.stats(habitId, { from: monthStart, to: monthEnd, today: today! }),
    enabled: Boolean(today),
    placeholderData: (prev) => (prev?.habit.id === habitId ? prev : undefined)
  })
  const logs = useLogsRange(today ? monthStart : null, today ? monthEnd : null)
  const monthLogs = useMemo(
    () =>
      new Map(
        (logs.data ?? [])
          .filter((l) => l.habitId === habitId)
          .map((l): [DayKey, HabitLog] => [l.date, l])
      ),
    [logs.data, habitId]
  )

  if (!today || stats.isPending) {
    return (
      <div className={cn('grid gap-4 py-6', pageGutter)}>
        <Skeleton className="h-16 w-full rounded-xl" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-xl" />
      </div>
    )
  }
  if (stats.isError || !stats.data) {
    const notFound = (stats.error as { statusCode?: number } | null)?.statusCode === 404
    return (
      <div className={cn('py-10', pageGutter)}>
        {notFound ? (
          <EmptyState
            title="This habit no longer exists"
            action={
              <Button asChild variant="outline">
                <Link href="/lifestyle/habit-tracker">Back to habits</Link>
              </Button>
            }
          />
        ) : (
          <LoadError what="this habit" onRetry={() => stats.refetch()} />
        )}
      </div>
    )
  }

  const { habit, stats: s, outcomes, weekdays, journal } = stats.data
  const canGoForward = monthStart < startOfMonthKey(today)

  return (
    <div className={cn('grid gap-5 pt-6 pb-16 sm:pt-8', pageGutter)}>
      <Link
        href="/lifestyle/habit-tracker"
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Habits
      </Link>

      <header className="flex items-start gap-4">
        <HabitIcon habit={habit} className="size-14 rounded-xl text-3xl" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-semibold text-2xl tracking-tight">{habit.name}</h1>
          <p className="text-sm text-muted-foreground">
            {frequencyLabel(habit)} · {HABIT_TIME_OF_DAY_LABELS[habit.timeOfDay]}
            {habit.type === 'numeric' && ` · goal ${formatAmount(habit.targetValue, habit.unit)}`}
            {habit.archivedAt && ' · archived'}
          </p>
          {habit.description && <p className="mt-2 text-sm">{habit.description}</p>}
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
            <Pencil /> <span className="hidden sm:inline">Edit</span>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon-sm" aria-label="More actions">
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {habit.archivedAt ? (
                <DropdownMenuItem onSelect={() => unarchive.mutate(habit.id)}>
                  <ArchiveRestore /> Restore
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  onSelect={() =>
                    archive.mutate(habit, {
                      onSuccess: () => router.push('/lifestyle/habit-tracker')
                    })
                  }
                >
                  <Archive /> Archive
                </DropdownMenuItem>
              )}
              <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(true)}>
                <Trash2 /> Delete…
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {habit.archivedAt && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted px-4 py-3 text-sm">
          <span className="text-muted-foreground">
            This habit is archived. It won't show up on your daily list.
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => unarchive.mutate(habit.id)}
            disabled={unarchive.isPending}
          >
            <ArchiveRestore /> Restore
          </Button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat
          icon={Flame}
          label="Current streak"
          value={s.currentStreak.length}
          sub={`${s.currentStreak.unit}, next goal ${nextMilestone(s.currentStreak)}`}
        />
        <Stat
          icon={Trophy}
          label="Best streak"
          value={s.longestStreak.length}
          sub={s.longestStreak.unit}
        />
        <Stat
          icon={Target}
          label="Last 30 days"
          value={formatRate(s.last30.rate)}
          sub={`${s.last30.completed} of ${s.last30.due} scheduled`}
        />
        <Stat
          icon={CalendarDays}
          label="Total"
          value={s.totalCompletions}
          sub={
            s.lastCompletedOn
              ? `last: ${dayLabel(s.lastCompletedOn, today)}`
              : `since ${dayKeyToLocalDate(habit.startDate).toLocaleDateString()}`
          }
        />
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,27rem)_minmax(0,1fr)]">
        <DashCard>
          <CardHead
            title={dayKeyToLocalDate(monthStart).toLocaleDateString(undefined, {
              month: 'long',
              year: 'numeric'
            })}
            description="Tap a day to log or correct it"
            icon={CalendarDays}
            action={
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  onClick={() => setMonth(addMonthsKey(monthStart, -1))}
                  aria-label="Previous month"
                >
                  <ChevronLeft />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  onClick={() => setMonth(addMonthsKey(monthStart, 1))}
                  disabled={!canGoForward}
                  aria-label="Next month"
                >
                  <ChevronRight />
                </Button>
              </div>
            }
          />
          <div className="px-5 pb-5">
            <MonthCalendar
              habit={habit}
              monthStart={monthStart}
              today={today}
              outcomes={outcomes}
              logs={monthLogs}
            />
          </div>
        </DashCard>
        <div className="grid gap-5">
          {habit.type === 'numeric' && (
            <DashCard>
              <CardHead title="Amount per day" icon={BarChart3} />
              <div className="px-5 pb-5">
                <AmountChart habit={habit} monthStart={monthStart} logs={monthLogs} />
              </div>
            </DashCard>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            <DashCard>
              <CardHead title="By weekday" description="Last 13 weeks" />
              <ul className="grid gap-2.5 px-5 pb-5">
                {[1, 2, 3, 4, 5, 6, 0].map((wd) => {
                  const w = weekdays.find((x) => x.weekday === wd)!
                  return (
                    <li
                      key={wd}
                      className="grid grid-cols-[2.5rem_1fr_3rem] items-center gap-3 text-xs"
                    >
                      <span className="text-muted-foreground">{WEEKDAY_SHORT[wd]}</span>
                      <span
                        className="h-2 overflow-hidden rounded-full bg-muted"
                        title={w.due ? `${w.completed} of ${w.due}` : 'Not scheduled'}
                      >
                        <span
                          className="block h-full rounded-full"
                          style={{
                            width: `${Math.round((w.rate ?? 0) * 100)}%`,
                            backgroundColor: OUTCOME_META.completed.color
                          }}
                        />
                      </span>
                      <span className="text-right tabular-nums">
                        {w.due ? formatRate(w.rate) : '-'}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </DashCard>
            <DashCard>
              <CardHead
                title="Journal"
                description="Notes you left on check-ins"
                icon={NotebookPen}
              />
              <div className="px-5 pb-5">
                {journal.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Add a note from a habit’s menu to see it here.
                  </p>
                ) : (
                  <ol className="grid max-h-72 gap-3 overflow-y-auto pr-1">
                    {journal.map((j) => (
                      <li key={j.date} className="border-l-2 border-border pl-3">
                        <p className="text-xs text-muted-foreground">
                          {dayLabel(j.date, today)} ·{' '}
                          <span
                            style={{
                              color:
                                OUTCOME_META[j.status].color === 'var(--viz-muted)'
                                  ? undefined
                                  : OUTCOME_META[j.status].color
                            }}
                          >
                            {OUTCOME_META[j.status].label}
                          </span>
                        </p>
                        <p className="whitespace-pre-wrap text-sm">{j.note}</p>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </DashCard>
          </div>
        </div>
      </div>

      <HabitSheet open={editing} onOpenChange={setEditing} habit={habit} today={today} />
      <DeleteHabitDialog
        habit={habit}
        open={deleting}
        onOpenChange={setDeleting}
        onDeleted={() => router.push('/lifestyle/habit-tracker')}
      />
    </div>
  )
}
