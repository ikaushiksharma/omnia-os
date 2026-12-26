import type { Habit, HabitDayItem } from '@repo/api-client'
import {
  type DayKey,
  type DayOutcome,
  dayKeyToLocalDate,
  diffDaysKey,
  type HabitColor,
  type Streak,
  scheduledWeekdays,
  timesPerWeek,
  WEEKDAY_SHORT
} from '@repo/core'

/**
 * Tailwind needs literal class names, so every habit colour spells its classes out in full.
 * Tints are used at low opacity so they read in light and dark themes alike.
 */
export const HABIT_COLOR_CLASSES: Record<
  HabitColor,
  { swatch: string; soft: string; text: string; bar: string }
> = {
  violet: {
    swatch: 'bg-violet-500',
    soft: 'bg-violet-500/15',
    text: 'text-violet-600 dark:text-violet-300',
    bar: 'bg-violet-500'
  },
  blue: {
    swatch: 'bg-blue-500',
    soft: 'bg-blue-500/15',
    text: 'text-blue-600 dark:text-blue-300',
    bar: 'bg-blue-500'
  },
  cyan: {
    swatch: 'bg-cyan-500',
    soft: 'bg-cyan-500/15',
    text: 'text-cyan-700 dark:text-cyan-300',
    bar: 'bg-cyan-500'
  },
  emerald: {
    swatch: 'bg-emerald-500',
    soft: 'bg-emerald-500/15',
    text: 'text-emerald-700 dark:text-emerald-300',
    bar: 'bg-emerald-500'
  },
  lime: {
    swatch: 'bg-lime-500',
    soft: 'bg-lime-500/15',
    text: 'text-lime-700 dark:text-lime-300',
    bar: 'bg-lime-500'
  },
  amber: {
    swatch: 'bg-amber-500',
    soft: 'bg-amber-500/15',
    text: 'text-amber-700 dark:text-amber-300',
    bar: 'bg-amber-500'
  },
  orange: {
    swatch: 'bg-orange-500',
    soft: 'bg-orange-500/15',
    text: 'text-orange-700 dark:text-orange-300',
    bar: 'bg-orange-500'
  },
  rose: {
    swatch: 'bg-rose-500',
    soft: 'bg-rose-500/15',
    text: 'text-rose-700 dark:text-rose-300',
    bar: 'bg-rose-500'
  },
  pink: {
    swatch: 'bg-pink-500',
    soft: 'bg-pink-500/15',
    text: 'text-pink-700 dark:text-pink-300',
    bar: 'bg-pink-500'
  },
  slate: {
    swatch: 'bg-slate-500',
    soft: 'bg-slate-500/15',
    text: 'text-slate-700 dark:text-slate-300',
    bar: 'bg-slate-500'
  }
}

export function habitColor(habit: Pick<Habit, 'color'>) {
  return HABIT_COLOR_CLASSES[habit.color ?? 'violet'] ?? HABIT_COLOR_CLASSES.violet
}

/** Outcome colours use the app's reserved status hues and always ship with a label. */
export const OUTCOME_META: Record<DayOutcome, { label: string; color: string }> = {
  completed: { label: 'Done', color: 'var(--viz-good)' },
  partial: { label: 'In progress', color: 'var(--viz-warning)' },
  skipped: { label: 'Skipped', color: 'var(--viz-muted)' },
  missed: { label: 'Missed', color: 'var(--viz-critical)' },
  pending: { label: 'To do', color: 'var(--viz-seq-0)' },
  not_due: { label: 'Not scheduled', color: 'transparent' },
  before_start: { label: 'Before start', color: 'transparent' },
  future: { label: 'Upcoming', color: 'transparent' }
}

export function frequencyLabel(habit: Pick<Habit, 'frequencyType' | 'frequencyValues'>): string {
  const schedule = {
    ...habit,
    type: 'boolean' as const,
    targetValue: null,
    startDate: '2000-01-01'
  }
  if (habit.frequencyType === 'times_per_week') {
    const n = timesPerWeek(schedule)
    return n === 1 ? 'Once a week' : `${n}× a week`
  }
  if (habit.frequencyType === 'specific_days') {
    const days = scheduledWeekdays(schedule)
    if (days.length === 7) return 'Every day'
    if (days.join() === '1,2,3,4,5') return 'Weekdays'
    if (days.join() === '0,6') return 'Weekends'
    return days.map((d) => WEEKDAY_SHORT[d]).join(', ')
  }
  return 'Every day'
}

export function formatAmount(value: number | null | undefined, unit?: string | null): string {
  const v = value ?? 0
  const text = Number.isInteger(v)
    ? v.toLocaleString()
    : v.toLocaleString(undefined, { maximumFractionDigits: 2 })
  return unit ? `${text} ${unit}` : text
}

export function streakLabel(streak: Streak): string {
  const unit = streak.unit === 'weeks' ? 'week' : 'day'
  return `${streak.length}-${unit} streak`
}

/** The break a habit is on, or has planned next. */
export function activePause(habit: Pick<Habit, 'pauses'>, today: DayKey) {
  return habit.pauses.find((p) => p.to === null || p.to >= today)
}

export function formatRate(rate: number | null | undefined): string {
  return rate == null ? '-' : `${Math.round(rate * 100)}%`
}

export function dayLabel(date: DayKey, today: DayKey, style: 'long' | 'short' = 'long'): string {
  const diff = diffDaysKey(date, today)
  if (diff === 0) return 'Today'
  if (diff === -1) return 'Yesterday'
  return dayKeyToLocalDate(date).toLocaleDateString(undefined, {
    weekday: style === 'long' ? 'long' : 'short',
    month: 'short',
    day: 'numeric'
  })
}

export function formatReminder(time: string): string {
  const [h] = time.split(':').map(Number)
  return new Date(2000, 0, 1, h ?? 0).toLocaleTimeString(undefined, { hour: 'numeric' })
}

/** "Done for the week" counts as done in progress totals, matching the API's summary. */
export function isItemDone(item: Pick<HabitDayItem, 'outcome' | 'weekly'>): boolean {
  return item.outcome === 'completed' || item.weekly?.state === 'met'
}
