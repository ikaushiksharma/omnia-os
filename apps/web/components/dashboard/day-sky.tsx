'use client'

import type { DashboardEvent } from '@repo/api-client'
import { type DayKey, dayKeyToLocalDate, dueDay } from '@repo/core'
import { Tooltip, TooltipContent, TooltipTrigger } from '@repo/ui/components/tooltip'
import { cn } from '@repo/ui/lib/utils'
import Link from 'next/link'
import { type CSSProperties, type ReactNode, useEffect, useState } from 'react'
import { useOpenTasks } from '@/components/productivity/todo/use-tasks'
import { useSize } from '@/lib/hooks/use-size'
import { useMinute, useToday } from '@/lib/hooks/use-today'
import { Briefing } from './briefing'
import {
  arcPaths,
  currentStop,
  type DayStop,
  dayWindow,
  pointOn,
  skyPhase,
  untilLabel
} from './day-arc'

const HOUR = 3_600_000

function greetingFor(hour: number) {
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

const clock = (time: number) =>
  new Date(time).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
const hourLabel = (time: number) =>
  new Date(time).toLocaleTimeString(undefined, { hour: 'numeric' })

/** Meetings with a time, plus tasks due at a time today. */
function useStops(today: DayKey | null, events: DashboardEvent[]): DayStop[] {
  const { data: tasks = [] } = useOpenTasks()
  if (!today) return []
  const timed = events
    .filter((e) => !e.allDay)
    .map((e) => ({
      id: e.id,
      title: e.title,
      start: +new Date(e.startTime),
      end: +new Date(e.endTime)
    }))
  const due = tasks
    .filter((t) => t.dueTime && t.dueDate && dueDay(t.dueDate) === today)
    .map((t) => {
      const [h = 0, m = 0] = (t.dueTime ?? '').split(':').map(Number)
      const at = dayKeyToLocalDate(today).setHours(h, m, 0, 0)
      return { id: t.id, title: t.title, start: at, end: at }
    })
  return [...timed, ...due]
}

// The sun rises along the arc once per visit, not every time Home is opened again.
let risen = false

function Arc({ midnight, now, stops }: { midnight: number; now: number; stops: DayStop[] }) {
  const [box, { width, height }] = useSize<HTMLDivElement>()
  const [rising] = useState(!risen)
  useEffect(() => {
    risen = true
  }, [])

  const base = height - 26
  const arc = { from: [12, base], bend: [width / 2, 56 - base], to: [width - 12, base] } as const
  const { from, share } = dayWindow(midnight, now, stops)
  const { whole, passed } = arcPaths(arc, share(now))
  const hours = Array.from({ length: 24 - from + 1 }, (_, i) => from + i).filter((h) => h % 3 === 0)

  return (
    <div ref={box} className={cn('relative h-32 min-w-0 lg:h-44', rising && 'day-sky-rising')}>
      {width > 0 && (
        <>
          <svg
            width={width}
            height={height}
            className="absolute inset-0 overflow-visible"
            aria-hidden="true"
          >
            <path
              d={whole}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.28}
              strokeWidth={1.5}
              strokeDasharray="2 6"
              strokeLinecap="round"
            />
            <path
              d={passed}
              pathLength={1}
              className="day-sky-passed"
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.8}
              strokeWidth={2}
              strokeLinecap="round"
            />
          </svg>
          {hours.map((h) => (
            <span
              key={h}
              aria-hidden
              className="absolute bottom-0 -translate-x-1/2 text-[11px] whitespace-nowrap tabular-nums opacity-65"
              style={{ left: pointOn(arc, share(midnight + h * HOUR))[0] }}
            >
              {hourLabel(midnight + h * HOUR)}
            </span>
          ))}
          {stops.map((stop) => {
            const [x, y] = pointOn(arc, share(stop.start))
            return (
              <Tooltip key={stop.id}>
                <TooltipTrigger asChild>
                  <Link
                    href="/productivity/calendar"
                    aria-label={`${stop.title}, ${clock(stop.start)}`}
                    className="group absolute flex size-7 -translate-1/2 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-current"
                    style={{ left: x, top: y }}
                  >
                    <span
                      className={cn(
                        'size-2.5 rounded-full border-2 border-current transition-transform duration-150 group-hover:scale-140',
                        stop.end <= now ? 'bg-current' : 'bg-[var(--sky-low)]'
                      )}
                    />
                  </Link>
                </TooltipTrigger>
                <TooltipContent>
                  {clock(stop.start)} · {stop.title}
                </TooltipContent>
              </Tooltip>
            )
          })}
          <span
            aria-hidden
            className="day-sky-body"
            style={{ offsetPath: `path("${passed}")` } as CSSProperties}
          />
        </>
      )}
    </div>
  )
}

/**
 * The top of Home. The sky follows the hour, and the day is one arc: what has passed is drawn
 * solid, meetings and timed tasks sit where they happen, and the sun or moon is now.
 */
export function DaySky({
  name,
  events,
  actions
}: {
  name?: string
  events: DashboardEvent[]
  actions: ReactNode
}) {
  const today = useToday()
  const now = useMinute()
  const stops = useStops(today, events)
  const hour = now === null ? null : new Date(now).getHours()
  const current = now === null ? null : currentStop(stops, now)

  return (
    <section
      aria-label="Your day"
      data-phase={hour === null ? undefined : skyPhase(hour)}
      className="day-sky relative isolate overflow-hidden rounded-3xl p-5 sm:p-7"
    >
      <div className="absolute top-4 right-4 z-10 sm:top-5 sm:right-5">{actions}</div>
      <div className="grid gap-x-8 gap-y-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-end">
        <div className="flex min-h-40 min-w-0 flex-col lg:min-h-44">
          <p className="text-sm opacity-75">
            {today
              ? dayKeyToLocalDate(today).toLocaleDateString(undefined, {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric'
                })
              : '\u00a0'}
          </p>
          <h1 className="mt-1 mb-3 text-3xl max-sm:pr-12 font-semibold tracking-[-0.035em] text-balance sm:text-4xl">
            {hour === null ? (
              <>
                <span className="sr-only">Home</span>
                {'\u00a0'}
              </>
            ) : (
              `${greetingFor(hour)}${name ? `, ${name}` : ''}`
            )}
          </h1>
          <Briefing today={today} />
          <p className="mt-auto flex min-h-8 items-center pt-2">
            {current && now !== null && (
              <Link
                href="/productivity/calendar"
                className="flex max-w-full items-center gap-2 rounded-full bg-[var(--sky-chip)] py-1.5 pr-3 pl-2.5 text-xs font-medium transition-colors outline-none hover:bg-[var(--sky-chip-hover)] focus-visible:ring-2 focus-visible:ring-current"
              >
                <span className="size-2 shrink-0 rounded-full bg-[var(--sky-body)]" aria-hidden />
                <span className="truncate">{current.stop.title}</span>
                <span className="shrink-0 tabular-nums opacity-75">
                  {current.running
                    ? `until ${clock(current.stop.end)}`
                    : untilLabel(current.stop.start, now)}
                </span>
              </Link>
            )}
          </p>
        </div>
        {today && now !== null ? (
          <Arc midnight={+dayKeyToLocalDate(today)} now={now} stops={stops} />
        ) : (
          <div className="h-32 lg:h-44" />
        )}
      </div>
    </section>
  )
}
