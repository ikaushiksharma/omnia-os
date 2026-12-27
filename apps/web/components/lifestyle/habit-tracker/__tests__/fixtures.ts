import type { Habit, HabitDay, HabitDayItem } from '@repo/api-client'

export function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'h1',
    name: 'Read',
    description: null,
    icon: '📚',
    color: 'blue',
    type: 'boolean',
    targetValue: null,
    unit: null,
    stepValue: null,
    frequencyType: 'daily',
    frequencyValues: null,
    timeOfDay: 'anytime',
    startDate: '2026-09-01',
    position: 0,
    archivedAt: null,
    presetKey: null,
    category: null,
    pauses: [],
    reminder: null,
    createdAt: '2026-09-01T00:00:00Z',
    updatedAt: '2026-09-01T00:00:00Z',
    ...overrides
  }
}

export function makeItem(habit: Habit, overrides: Partial<HabitDayItem> = {}): HabitDayItem {
  return {
    habit,
    log: null,
    outcome: 'pending',
    streak: { length: 3, unit: 'days' },
    weekly: null,
    needsAttention: true,
    ...overrides
  }
}

export function makeDay(items: HabitDayItem[], date = '2026-09-16'): HabitDay {
  return {
    date,
    today: date,
    items,
    summary: { total: items.length, done: 0, remaining: items.length }
  }
}
