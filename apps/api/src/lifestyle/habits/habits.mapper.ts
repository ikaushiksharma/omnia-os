import type { HabitLogLike, HabitPause, HabitSchedule } from '@repo/core'
import type { Habit, HabitLog, NotificationSettings } from '../../generated/prisma/client'
import type { HabitDto, HabitLogDto } from './habits.types'

export type HabitRow = Habit & { notificationSettings?: NotificationSettings[] }

/** Prisma stores `frequencyValues` as JSON; anything malformed is treated as "no values". */
export function parseFrequencyValues(raw: unknown): number[] | number | null {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw
  if (Array.isArray(raw)) return raw.filter((n): n is number => typeof n === 'number')
  return null
}

export function toSchedule(
  habit: Pick<
    Habit,
    'type' | 'targetValue' | 'frequencyType' | 'frequencyValues' | 'startDate' | 'pauses'
  >
): HabitSchedule {
  return {
    type: habit.type,
    targetValue: habit.targetValue,
    frequencyType: habit.frequencyType,
    frequencyValues: parseFrequencyValues(habit.frequencyValues),
    startDate: habit.startDate,
    pauses: habit.pauses as unknown as HabitPause[]
  }
}

export function toLogLike(log: Pick<HabitLog, 'date' | 'status' | 'value'>): HabitLogLike {
  return { date: log.date, status: log.status, value: log.value }
}

export function toHabitDto(habit: HabitRow): HabitDto {
  const reminder = habit.notificationSettings?.find((s) => s.habitId === habit.id) ?? null
  return {
    id: habit.id,
    name: habit.name,
    description: habit.description,
    icon: habit.icon,
    color: habit.color,
    type: habit.type,
    targetValue: habit.targetValue,
    unit: habit.unit,
    stepValue: habit.stepValue,
    frequencyType: habit.frequencyType,
    frequencyValues: parseFrequencyValues(habit.frequencyValues),
    timeOfDay: habit.timeOfDay,
    startDate: habit.startDate,
    position: habit.position,
    archivedAt: habit.archivedAt?.toISOString() ?? null,
    presetKey: habit.presetKey,
    category: habit.category,
    pauses: habit.pauses as unknown as HabitPause[],
    reminder: reminder
      ? { reminderTime: reminder.reminderTime, isEnabled: reminder.isEnabled }
      : null,
    createdAt: habit.createdAt.toISOString(),
    updatedAt: habit.updatedAt.toISOString()
  }
}

export function toLogDto(
  log: Pick<HabitLog, 'habitId' | 'date' | 'status' | 'value' | 'note' | 'updatedAt'>
): HabitLogDto {
  return {
    habitId: log.habitId,
    date: log.date,
    status: log.status,
    value: log.value,
    note: log.note,
    updatedAt: log.updatedAt.toISOString()
  }
}
