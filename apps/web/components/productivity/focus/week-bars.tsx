import { dayKeyToLocalDate } from '@repo/core'
import { cn } from '@repo/ui/lib/utils'
import { formatDayLabel, formatMinutes } from '@/components/dashboard/shared'

/** Focus time per day, today emphasised. Shared by the Focus page and Home. */
export function WeekBars({
  days,
  today,
  className
}: {
  days: { date: string; minutes: number }[]
  today: string | null
  className?: string
}) {
  const peak = Math.max(...days.map((d) => d.minutes), 1)
  return (
    <ul className={cn('flex h-32 gap-2', className)} aria-label="Focus time in the last 7 days">
      {days.map(({ date, minutes }, i) => {
        const isToday = date === today
        const summary = `${formatDayLabel(date)}: ${formatMinutes(minutes)}`
        return (
          <li
            key={date}
            className="flex min-w-0 flex-1 flex-col items-center gap-1.5"
            title={summary}
          >
            <span className="sr-only">{summary}</span>
            <span className="flex w-full flex-1 items-end justify-center" aria-hidden>
              <span
                className="ui-grow-y w-full max-w-8 rounded-t-[6px] rounded-b-[2px]"
                style={{
                  transitionDelay: `${i * 30}ms`,
                  height: minutes > 0 ? `${Math.max(6, (minutes / peak) * 100)}%` : 2,
                  backgroundColor: isToday ? 'var(--viz-2)' : 'var(--viz-muted)'
                }}
              />
            </span>
            <span
              className={cn('text-xs', isToday ? 'font-semibold' : 'text-muted-foreground')}
              aria-hidden
            >
              {dayKeyToLocalDate(date).toLocaleDateString(undefined, { weekday: 'narrow' })}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
