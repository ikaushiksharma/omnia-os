'use client'

import { CircleDashed, Loader2, Moon, Sparkles, Sun, SunDim } from 'lucide-react'
import { useMemo } from 'react'
import { Habit, TimeOfDay, useHabitStore } from '@/lib/store/habits-store'
import HabitItem from './habit-item'

interface HabitListProps {
  selectedDate: string
}

const TIME_GROUPS: { time: TimeOfDay; label: string; icon: React.ReactNode; gradient: string }[] = [
  {
    time: 'morning',
    label: 'Morning',
    icon: <Sun size={14} />,
    gradient: 'from-amber-500/20 to-orange-500/20'
  },
  {
    time: 'afternoon',
    label: 'Afternoon',
    icon: <SunDim size={14} />,
    gradient: 'from-yellow-500/20 to-amber-500/20'
  },
  {
    time: 'evening',
    label: 'Evening',
    icon: <Moon size={14} />,
    gradient: 'from-indigo-500/20 to-violet-500/20'
  },
  {
    time: 'anytime',
    label: 'Anytime',
    icon: <CircleDashed size={14} />,
    gradient: 'from-primary/20 to-secondary/20'
  }
]

export default function HabitList({ selectedDate }: HabitListProps) {
  const { habits, logs } = useHabitStore()

  const groupedHabits = useMemo(() => {
    const groups: Record<TimeOfDay, Habit[]> = {
      morning: [],
      afternoon: [],
      evening: [],
      anytime: []
    }
    habits.forEach((h) => groups[h.timeOfDay].push(h))
    return groups
  }, [habits])

  const completionCount = useMemo(() => {
    return logs.filter((l) => l.date === selectedDate && l.status === 'completed').length
  }, [logs, selectedDate])

  const totalForDate = habits.length

  if (habits.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-56 gap-4 text-center">
        <div className="w-16 h-16 rounded-2xl glass-tier-2 border border-border flex items-center justify-center">
          <Sparkles size={28} className="text-primary/60" />
        </div>
        <div>
          <p className="text-foreground font-medium">No habits yet</p>
          <p className="text-muted-foreground text-sm mt-1">
            Click the{' '}
            <span className="inline-flex items-center gap-0.5 font-mono text-xs bg-muted px-1.5 py-0.5 rounded">
              +
            </span>{' '}
            button to create your first habit
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Progress Summary */}
      {totalForDate > 0 && (
        <div className="glass-tier-2 border border-border rounded-xl p-4 flex items-center gap-4">
          <div className="flex-1">
            <div className="flex justify-between text-xs text-muted-foreground mb-2">
              <span>Daily Progress</span>
              <span className="font-medium text-foreground">
                {completionCount} / {totalForDate}
              </span>
            </div>
            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary to-secondary rounded-full transition-all duration-700 ease-out"
                style={{
                  width: `${totalForDate > 0 ? (completionCount / totalForDate) * 100 : 0}%`
                }}
              />
            </div>
          </div>
          {completionCount === totalForDate && totalForDate > 0 && (
            <div className="text-xs font-medium text-emerald-500 flex items-center gap-1">
              <Sparkles size={12} />
              All done!
            </div>
          )}
        </div>
      )}

      {/* Time Groups */}
      {TIME_GROUPS.map(({ time, label, icon, gradient }) => {
        const groupHabits = groupedHabits[time]
        if (!groupHabits.length) return null

        const groupCompleted = groupHabits.filter((h) =>
          logs.some(
            (l) => l.habitId === h.id && l.date === selectedDate && l.status === 'completed'
          )
        ).length

        return (
          <div key={time}>
            <div className="flex items-center gap-2 mb-3 px-1">
              <div
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gradient-to-r ${gradient} border border-border/50 text-xs font-semibold text-foreground`}
              >
                {icon}
                {label}
              </div>
              <div className="text-xs text-muted-foreground">
                {groupCompleted}/{groupHabits.length}
              </div>
            </div>
            <div className="space-y-2">
              {groupHabits.map((habit) => (
                <HabitItem key={habit.id} habit={habit} selectedDate={selectedDate} />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
