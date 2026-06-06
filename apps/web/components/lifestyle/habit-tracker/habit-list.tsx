'use client'

import { CircleDashed, Moon, Sun, SunDim } from 'lucide-react'
import { useMemo } from 'react'
import { Habit, TimeOfDay, useHabitStore } from '@/lib/store/habits-store'
import HabitItem from './habit-item'

interface HabitListProps {
  selectedDate: string
}

export default function HabitList({ selectedDate }: HabitListProps) {
  const { habits } = useHabitStore()

  const groupedHabits = useMemo(() => {
    const groups: Record<TimeOfDay, Habit[]> = {
      morning: [],
      afternoon: [],
      evening: [],
      anytime: []
    }

    habits.forEach((h) => {
      groups[h.timeOfDay].push(h)
    })

    return groups
  }, [habits])

  if (habits.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48 text-slate-400">
        <CircleDashed size={48} className="mb-4 opacity-20" />
        <p>No habits yet. Create one to get started.</p>
      </div>
    )
  }

  const renderGroup = (title: string, time: TimeOfDay, icon: React.ReactNode) => {
    const groupHabits = groupedHabits[time]
    if (groupHabits.length === 0) return null

    return (
      <div key={time} className="mb-8">
        <div className="flex items-center space-x-2 mb-4 px-2">
          <div className="text-slate-400 dark:text-slate-500">{icon}</div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </h2>
        </div>
        <div className="space-y-3">
          {groupHabits.map((habit) => (
            <HabitItem key={habit.id} habit={habit} selectedDate={selectedDate} />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div>
      {renderGroup('Morning', 'morning', <Sun size={18} />)}
      {renderGroup('Afternoon', 'afternoon', <SunDim size={18} />)}
      {renderGroup('Evening', 'evening', <Moon size={18} />)}
      {renderGroup('Anytime', 'anytime', <CircleDashed size={18} />)}
    </div>
  )
}
