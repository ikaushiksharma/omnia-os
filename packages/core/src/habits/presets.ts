import type { HabitColor, HabitFrequency, HabitTimeOfDay, HabitType } from './constants'

export interface HabitPreset {
  key: string
  category: 'health' | 'mind' | 'productivity' | 'lifestyle'
  name: string
  description: string
  icon: string
  color: HabitColor
  type: HabitType
  targetValue: number | null
  unit: string | null
  stepValue: number | null
  frequencyType: HabitFrequency
  frequencyValues: number[] | number | null
  timeOfDay: HabitTimeOfDay
}

const boolean = { type: 'boolean', targetValue: null, unit: null, stepValue: null } as const
const daily = { frequencyType: 'daily', frequencyValues: null } as const

export const HABIT_PRESETS: readonly HabitPreset[] = [
  {
    key: 'water',
    category: 'health',
    name: 'Drink water',
    description: 'Stay hydrated through the day.',
    icon: '💧',
    color: 'cyan',
    type: 'numeric',
    targetValue: 8,
    unit: 'glasses',
    stepValue: 1,
    ...daily,
    timeOfDay: 'anytime'
  },
  {
    key: 'walk',
    category: 'health',
    name: 'Walk',
    description: 'Get your steps in.',
    icon: '🚶',
    color: 'emerald',
    type: 'numeric',
    targetValue: 8000,
    unit: 'steps',
    stepValue: 1000,
    ...daily,
    timeOfDay: 'anytime'
  },
  {
    key: 'workout',
    category: 'health',
    name: 'Work out',
    description: 'Strength or cardio session.',
    icon: '🏋️',
    color: 'orange',
    ...boolean,
    frequencyType: 'times_per_week',
    frequencyValues: 3,
    timeOfDay: 'morning'
  },
  {
    key: 'stretch',
    category: 'health',
    name: 'Stretch',
    description: 'Ten minutes of mobility.',
    icon: '🧘',
    color: 'lime',
    ...boolean,
    ...daily,
    timeOfDay: 'morning'
  },
  {
    key: 'sleep',
    category: 'health',
    name: 'In bed by 11',
    description: 'Protect your sleep window.',
    icon: '😴',
    color: 'violet',
    ...boolean,
    ...daily,
    timeOfDay: 'evening'
  },
  {
    key: 'vitamins',
    category: 'health',
    name: 'Take vitamins',
    description: '',
    icon: '💊',
    color: 'amber',
    ...boolean,
    ...daily,
    timeOfDay: 'morning'
  },
  {
    key: 'meditate',
    category: 'mind',
    name: 'Meditate',
    description: 'Sit quietly and breathe.',
    icon: '🪷',
    color: 'violet',
    type: 'numeric',
    targetValue: 10,
    unit: 'min',
    stepValue: 5,
    ...daily,
    timeOfDay: 'morning'
  },
  {
    key: 'journal',
    category: 'mind',
    name: 'Journal',
    description: 'Write a few lines about the day.',
    icon: '📓',
    color: 'amber',
    ...boolean,
    ...daily,
    timeOfDay: 'evening'
  },
  {
    key: 'read',
    category: 'mind',
    name: 'Read',
    description: 'Books, not feeds.',
    icon: '📚',
    color: 'blue',
    type: 'numeric',
    targetValue: 20,
    unit: 'pages',
    stepValue: 5,
    ...daily,
    timeOfDay: 'evening'
  },
  {
    key: 'gratitude',
    category: 'mind',
    name: 'Gratitude',
    description: 'Note three good things.',
    icon: '🙏',
    color: 'rose',
    ...boolean,
    ...daily,
    timeOfDay: 'evening'
  },
  {
    key: 'no-phone-am',
    category: 'mind',
    name: 'No phone first hour',
    description: '',
    icon: '📵',
    color: 'slate',
    ...boolean,
    ...daily,
    timeOfDay: 'morning'
  },
  {
    key: 'deep-work',
    category: 'productivity',
    name: 'Deep work',
    description: 'Focused, uninterrupted work.',
    icon: '🎯',
    color: 'blue',
    type: 'numeric',
    targetValue: 2,
    unit: 'hours',
    stepValue: 0.5,
    frequencyType: 'specific_days',
    frequencyValues: [1, 2, 3, 4, 5],
    timeOfDay: 'morning'
  },
  {
    key: 'plan-day',
    category: 'productivity',
    name: 'Plan tomorrow',
    description: 'Pick tomorrow’s top three.',
    icon: '🗒️',
    color: 'emerald',
    ...boolean,
    frequencyType: 'specific_days',
    frequencyValues: [0, 1, 2, 3, 4],
    timeOfDay: 'evening'
  },
  {
    key: 'inbox-zero',
    category: 'productivity',
    name: 'Inbox zero',
    description: '',
    icon: '📥',
    color: 'cyan',
    ...boolean,
    frequencyType: 'specific_days',
    frequencyValues: [1, 2, 3, 4, 5],
    timeOfDay: 'afternoon'
  },
  {
    key: 'learn',
    category: 'productivity',
    name: 'Practice a skill',
    description: 'Language, instrument, code.',
    icon: '🧠',
    color: 'pink',
    type: 'numeric',
    targetValue: 30,
    unit: 'min',
    stepValue: 10,
    frequencyType: 'times_per_week',
    frequencyValues: 4,
    timeOfDay: 'anytime'
  },
  {
    key: 'tidy',
    category: 'lifestyle',
    name: 'Tidy up',
    description: 'Ten-minute reset.',
    icon: '🧹',
    color: 'lime',
    ...boolean,
    ...daily,
    timeOfDay: 'evening'
  },
  {
    key: 'cook',
    category: 'lifestyle',
    name: 'Cook at home',
    description: '',
    icon: '🍳',
    color: 'orange',
    ...boolean,
    frequencyType: 'times_per_week',
    frequencyValues: 4,
    timeOfDay: 'evening'
  },
  {
    key: 'call-family',
    category: 'lifestyle',
    name: 'Call family',
    description: '',
    icon: '📞',
    color: 'rose',
    ...boolean,
    frequencyType: 'times_per_week',
    frequencyValues: 1,
    timeOfDay: 'anytime'
  }
]

export function findHabitPreset(key: string): HabitPreset | undefined {
  return HABIT_PRESETS.find((p) => p.key === key)
}
