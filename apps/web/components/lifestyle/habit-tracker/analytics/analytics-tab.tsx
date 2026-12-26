'use client'

import { type HabitAnalyticsOverview, habitAnalyticsApi } from '@repo/api-client'
import { addDaysKey, type DayKey, HABIT_TIME_OF_DAY_LABELS, WEEKDAY_SHORT } from '@repo/core'
import { Skeleton } from '@repo/ui/components/skeleton'
import { EmptyState } from '@repo/ui/components/state'
import { cn } from '@repo/ui/lib/utils'
import { useQuery } from '@tanstack/react-query'
import {
  Award,
  BarChart3,
  CalendarCheck,
  Flame,
  Sparkles,
  Target,
  TrendingDown
} from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'
import { CardHead, DashCard, DeltaPill, formatDayLabel } from '@/components/dashboard/shared'
import { formatRate, habitColor, streakLabel } from '../habit-display'
import { HabitIcon } from '../habit-icon'
import { habitKeys } from '../habits-keys'
import { LoadError } from '../today-list'
import { Heatmap } from './heatmap'

const RANGES = [7, 30, 90, 365] as const
type Range = (typeof RANGES)[number]

function RangePicker({ value, onChange }: { value: Range; onChange: (r: Range) => void }) {
  return (
    <fieldset className="flex items-center gap-0.5 rounded-lg border border-border bg-muted p-0.5">
      <legend className="sr-only">Time range</legend>
      {RANGES.map((r) => (
        <button
          key={r}
          type="button"
          aria-pressed={value === r}
          onClick={() => onChange(r)}
          className={cn(
            'rounded-md px-2.5 py-1 font-medium text-xs transition-colors',
            value === r
              ? 'bg-card text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          {r === 365 ? '1y' : `${r}d`}
        </button>
      ))}
    </fieldset>
  )
}

function Tile({
  icon: Icon,
  label,
  value,
  sub,
  children
}: {
  icon: React.ElementType
  label: string
  value: React.ReactNode
  sub?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <DashCard className="gap-1 p-4">
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="size-3.5" aria-hidden /> {label}
      </p>
      <p className="truncate font-semibold text-xl tabular-nums">{value}</p>
      {sub && <p className="truncate text-xs text-muted-foreground">{sub}</p>}
      {children}
    </DashCard>
  )
}

function InsightCard({ today }: { today: DayKey }) {
  const insight = useQuery({
    queryKey: habitKeys.insight(today),
    queryFn: () => habitAnalyticsApi.insight(today),
    staleTime: 60 * 60 * 1000
  })
  return (
    <DashCard>
      <CardHead
        title="Last week"
        description={
          insight.data
            ? `${formatDayLabel(insight.data.weekStart)} - ${formatDayLabel(insight.data.weekEnd)}`
            : 'Weekly reflection'
        }
        icon={Sparkles}
      />
      <div className="px-5 pb-5">
        {insight.isPending ? (
          <div className="grid gap-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
        ) : insight.isError ? (
          <p className="text-sm text-muted-foreground">No reflection available right now.</p>
        ) : (
          <p className="text-sm leading-relaxed">{insight.data.text}</p>
        )}
      </div>
    </DashCard>
  )
}

function TrendCard({ data, range }: { data: HabitAnalyticsOverview; range: Range }) {
  const series = data.trend.map((p) => ({
    ...p,
    pct: p.rate == null ? null : Math.round(p.rate * 100)
  }))
  const tickInterval = Math.max(0, Math.ceil(series.length / 6) - 1)
  return (
    <DashCard>
      <CardHead
        title="Completion rate"
        description={`Share of scheduled check-ins done each day · last ${range === 365 ? 'year' : `${range} days`}`}
        icon={CalendarCheck}
      />
      <div className="px-2 pb-4">
        {/* Recharts' own container, not @repo/ui's ChartContainer: the UI package resolves a second
            copy of recharts, and Recharts 3 passes the size through context, so a chart from one
            copy inside a container from the other renders at 0×0. */}
        <div className="h-[220px] w-full text-xs">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={series} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="habit-rate-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--viz-good)" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="var(--viz-good)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis
                dataKey="date"
                tickFormatter={formatDayLabel}
                interval={tickInterval}
                tickLine={false}
                axisLine={false}
                tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
              />
              <YAxis
                domain={[0, 100]}
                ticks={[0, 50, 100]}
                tickFormatter={(v) => `${v}%`}
                width={40}
                tickLine={false}
                axisLine={false}
                tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
              />
              <Tooltip
                cursor={{ stroke: 'var(--border)' }}
                content={({ active, payload }) => {
                  const p = payload?.[0]?.payload as (typeof series)[number] | undefined
                  if (!active || !p) return null
                  return (
                    <div className="rounded-xl border border-border bg-popover px-3 py-2 text-xs shadow-lg">
                      <p className="mb-1 font-medium">{formatDayLabel(p.date)}</p>
                      <p>
                        {p.due
                          ? `${p.completed} of ${p.due} done (${p.pct}%)`
                          : p.completed
                            ? `${p.completed} done`
                            : 'Nothing scheduled'}
                      </p>
                    </div>
                  )
                }}
              />
              <Area
                type="monotone"
                dataKey="pct"
                stroke="var(--viz-good)"
                strokeWidth={2}
                fill="url(#habit-rate-fill)"
                connectNulls={false}
                dot={false}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </DashCard>
  )
}

function Bars({
  rows
}: {
  rows: { key: string; label: string; rate: number | null; detail: string }[]
}) {
  return (
    <ul className="grid gap-2.5">
      {rows.map((r) => (
        <li key={r.key} className="grid grid-cols-[4.5rem_1fr_3rem] items-center gap-3 text-xs">
          <span className="truncate text-muted-foreground">{r.label}</span>
          <span className="h-2 overflow-hidden rounded-full bg-foreground/10" title={r.detail}>
            <span
              className="block h-full rounded-full bg-[var(--viz-good)]"
              style={{ width: `${Math.round((r.rate ?? 0) * 100)}%` }}
            />
          </span>
          <span className="text-right tabular-nums">{formatRate(r.rate)}</span>
        </li>
      ))}
    </ul>
  )
}

export function AnalyticsTab({ today }: { today: DayKey }) {
  const [range, setRange] = useState<Range>(30)
  const from = addDaysKey(today, -(range - 1))
  const q = useQuery({
    queryKey: habitKeys.analytics(from, today, today),
    queryFn: () => habitAnalyticsApi.overview({ from, to: today, today }),
    placeholderData: (prev) => prev
  })

  if (q.isPending) {
    return (
      <div className="grid gap-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    )
  }
  if (q.isError || !q.data) return <LoadError what="insights" onRetry={() => q.refetch()} />
  const d = q.data
  if (d.summary.activeHabits === 0) {
    return (
      <EmptyState
        icon={BarChart3}
        title="No insights yet"
        description="Insights appear once you've tracked a habit for a few days."
        className="rounded-xl border border-dashed"
      />
    )
  }
  const delta =
    d.summary.rate != null && d.summary.previousRate != null
      ? Math.round((d.summary.rate - d.summary.previousRate) * 100)
      : null
  const habitsByRate = [...d.habits].sort((a, b) => (b.rate ?? -1) - (a.rate ?? -1))

  return (
    <div
      className={cn(
        'grid grid-cols-[minmax(0,1fr)] gap-4 transition-opacity',
        q.isFetching && 'opacity-70'
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {formatDayLabel(d.from)} - {formatDayLabel(d.to)}
        </p>
        <RangePicker value={range} onChange={setRange} />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile
          icon={Target}
          label="Completion"
          value={formatRate(d.summary.rate)}
          sub={`${d.summary.completed} of ${d.summary.due} check-ins`}
        >
          {delta !== null && (
            <span className="mt-1">
              <DeltaPill percent={delta} periodLabel="the previous period" />
            </span>
          )}
        </Tile>
        <Tile
          icon={Flame}
          label="Best current streak"
          value={d.summary.bestCurrentStreak ? d.summary.bestCurrentStreak.streak.length : '-'}
          sub={
            d.summary.bestCurrentStreak
              ? `${d.summary.bestCurrentStreak.streak.unit} · ${d.summary.bestCurrentStreak.name}`
              : 'Start one today'
          }
        />
        <Tile
          icon={Award}
          label="Most consistent"
          value={d.summary.mostConsistent ? formatRate(d.summary.mostConsistent.rate) : '-'}
          sub={d.summary.mostConsistent?.name ?? 'Not enough data yet'}
        />
        <Tile
          icon={TrendingDown}
          label="Needs attention"
          value={d.summary.needsAttention ? formatRate(d.summary.needsAttention.rate) : 'All good'}
          sub={d.summary.needsAttention?.name ?? 'Every habit above 60%'}
        />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <TrendCard data={d} range={range} />
        <InsightCard today={today} />
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <DashCard>
          <CardHead title="Habits" description="Completion over this range, with streaks" />
          <ul className="grid gap-1 px-3 pb-4">
            {habitsByRate.map((h) => (
              <li key={h.habitId}>
                <Link
                  href={`/lifestyle/habit-tracker/${h.habitId}`}
                  prefetch
                  className="flex items-center gap-3 rounded-xl px-2 py-2 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <HabitIcon habit={h} className="size-8 text-base" />
                  <span className="grid min-w-0 flex-1 gap-1">
                    <span className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="truncate">{h.name}</span>
                      <span className="shrink-0 font-medium tabular-nums">
                        {formatRate(h.rate)}
                      </span>
                    </span>
                    <span className="h-1.5 overflow-hidden rounded-full bg-foreground/10">
                      <span
                        className={cn('block h-full rounded-full', habitColor(h).bar)}
                        style={{ width: `${Math.round((h.rate ?? 0) * 100)}%` }}
                      />
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {h.completed}/{h.due} · {streakLabel(h.currentStreak)} · best{' '}
                      {h.longestStreak.length}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </DashCard>

        <div className="grid gap-4">
          <DashCard>
            <CardHead title="By weekday" description="Which days hold up best" />
            <div className="px-5 pb-5">
              <Bars
                rows={[1, 2, 3, 4, 5, 6, 0].map((wd) => {
                  const w = d.weekdays.find((x) => x.weekday === wd)!
                  return {
                    key: String(wd),
                    label: WEEKDAY_SHORT[wd] ?? '',
                    rate: w.rate,
                    detail: `${w.completed} of ${w.due}`
                  }
                })}
              />
            </div>
          </DashCard>
          <DashCard>
            <CardHead title="By time of day" />
            <div className="px-5 pb-5">
              {d.timeOfDay.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No scheduled check-ins in this range.
                </p>
              ) : (
                <Bars
                  rows={d.timeOfDay.map((t) => ({
                    key: t.timeOfDay,
                    label: HABIT_TIME_OF_DAY_LABELS[t.timeOfDay],
                    rate: t.rate,
                    detail: `${t.completed} of ${t.due}`
                  }))}
                />
              )}
            </div>
          </DashCard>
        </div>
      </div>

      <DashCard>
        <CardHead
          title="The last year"
          description="Each square is a day. Darker means more habits were done. Tap a day for details"
        />
        <div className="px-5 pb-5">
          <Heatmap cells={d.heatmap} />
        </div>
      </DashCard>
    </div>
  )
}
