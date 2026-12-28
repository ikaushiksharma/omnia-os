import type { Habit, HabitLog } from '@repo/api-client'
import { type DayKey, dayKeyToLocalDate, eachDayKey, endOfMonthKey } from '@repo/core'
import { formatAmount } from './habit-display'

/** How much was logged each day of a month, against the daily goal. */
export function AmountChart({
  habit,
  monthStart,
  logs
}: {
  habit: Habit
  monthStart: DayKey
  logs: Map<DayKey, HabitLog>
}) {
  const days = eachDayKey(monthStart, endOfMonthKey(monthStart)).map((date) => ({
    date,
    value: logs.get(date)?.value ?? 0
  }))
  const goal = habit.targetValue ?? 0
  const top = Math.max(goal, ...days.map((d) => d.value)) * 1.1 || 1
  const logged = days.filter((d) => d.value > 0)
  const total = logged.reduce((sum, d) => sum + d.value, 0)

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {logged.length === 0 ? (
          'Nothing logged this month.'
        ) : (
          <>
            <span className="font-medium text-foreground tabular-nums">
              {formatAmount(total, habit.unit)}
            </span>{' '}
            in total, {formatAmount(Math.round((total / logged.length) * 10) / 10)} on an average
            logged day
          </>
        )}
      </p>
      <div className="relative">
        <ul className="flex h-36 gap-[3px]" aria-label="Amount per day">
          {days.map(({ date, value }) => {
            const label = `${dayKeyToLocalDate(date).toLocaleDateString(undefined, {
              day: 'numeric',
              month: 'short'
            })}: ${formatAmount(value, habit.unit)}`
            return (
              <li key={date} title={label} className="flex min-w-0 flex-1 items-end">
                <span className="sr-only">{label}</span>
                <span
                  aria-hidden
                  className="ui-grow-y w-full rounded-t-[3px]"
                  style={{
                    height: value > 0 ? `${(value / top) * 100}%` : 2,
                    backgroundColor: value >= goal ? 'var(--viz-good)' : 'var(--viz-muted)'
                  }}
                />
              </li>
            )
          })}
        </ul>
        {goal > 0 && (
          <div
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-foreground/40"
            style={{ bottom: `${(goal / top) * 100}%` }}
          >
            <span className="absolute right-0 bottom-0.5 rounded bg-card px-1 text-xs text-muted-foreground">
              Goal {formatAmount(goal, habit.unit)}
            </span>
          </div>
        )}
      </div>
      <div className="flex justify-between text-xs text-muted-foreground tabular-nums" aria-hidden>
        {[1, 8, 15, 22, days.length].map((n) => (
          <span key={n}>{n}</span>
        ))}
      </div>
    </div>
  )
}
