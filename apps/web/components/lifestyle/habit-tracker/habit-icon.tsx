import type { Habit } from '@repo/api-client'
import { cn } from '@repo/ui/lib/utils'
import { habitColor } from './habit-display'

export function HabitIcon({
  habit,
  className
}: {
  habit: Pick<Habit, 'icon' | 'name' | 'color'>
  className?: string
}) {
  const color = habitColor(habit)
  return (
    <span
      className={cn(
        'flex size-10 shrink-0 items-center justify-center rounded-xl text-lg',
        color.soft,
        className
      )}
      aria-hidden
    >
      {habit.icon || (
        <span className={cn('font-semibold text-sm', color.text)}>
          {habit.name.slice(0, 1).toUpperCase()}
        </span>
      )}
    </span>
  )
}
