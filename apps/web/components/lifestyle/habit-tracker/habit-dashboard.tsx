'use client'

import { analyticsApi } from '@repo/api-client'
import { useQuery } from '@tanstack/react-query'
import { BarChart3, Bell, Flame, Loader2, Plus, Trophy } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useHabitStore } from '@/lib/store/habits-store'
import { getLocalDateString } from '@/lib/utils/habit-utils'
import DateSelector from './date-selector'
import HabitForm from './habit-form'
import HabitList from './habit-list'
import NotificationSettings from './notification-settings'

export default function HabitDashboard() {
  const [selectedDate, setSelectedDate] = useState<string>('')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const fetchHabits = useHabitStore((state) => state.fetchHabits)

  const { data: streaks = [] } = useQuery({
    queryKey: ['streaks'],
    queryFn: () => analyticsApi.getStreaks(),
    enabled: mounted
  })

  useEffect(() => {
    setSelectedDate(getLocalDateString(new Date()))
    setMounted(true)
    fetchHabits()
  }, [fetchHabits])

  if (!mounted) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 size={24} className="text-muted-foreground animate-spin" />
      </div>
    )
  }

  const today = getLocalDateString(new Date())
  const isToday = selectedDate === today

  return (
    <div className="mx-auto max-w-7xl px-2 py-6 sm:px-4 md:px-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-foreground">Habits</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {isToday ? "Today's progress" : `Progress for ${selectedDate}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="analytics"
            className="p-2 rounded-xl glass-tier-2 border border-border text-muted-foreground hover:text-foreground hover:border-primary/40 transition-all"
            title="View Analytics"
          >
            <BarChart3 size={17} />
          </Link>
          <NotificationSettings />
          <button
            onClick={() => setIsFormOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:opacity-90 active:scale-95 transition-all shadow-sm shadow-primary/20"
          >
            <Plus size={16} />
            <span className="hidden sm:inline">New</span>
          </button>
        </div>
      </div>

      {/* Date Selector */}
      <div className="mb-5">
        <DateSelector selectedDate={selectedDate} onSelectDate={setSelectedDate} />
      </div>

      {/* Streaks */}
      {streaks.length > 0 && (
        <div className="mb-5">
          <h2 className="text-sm font-semibold text-muted-foreground mb-2 flex items-center gap-1.5">
            <Flame size={14} className="text-orange-400" />
            Streaks
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {streaks.map((s) => (
              <div
                key={s.habitId}
                className="rounded-xl glass-tier-2 border border-border px-3 py-2.5 flex flex-col gap-0.5"
              >
                <span className="text-xs text-muted-foreground truncate">{s.habitName}</span>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-foreground flex items-center gap-1">
                    <Flame size={12} className="text-orange-400" />
                    {s.currentStreak}d
                  </span>
                  {s.milestones.length > 0 && (
                    <span className="flex items-center gap-0.5 text-xs text-yellow-500">
                      <Trophy size={11} />
                      {Math.max(...s.milestones)}
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-muted-foreground">Best: {s.longestStreak}d</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Habits List */}
      <div className="flex-1 overflow-y-auto no-scrollbar pb-8">
        <HabitList selectedDate={selectedDate} />
      </div>

      {/* New Habit Form Modal */}
      {isFormOpen && <HabitForm onClose={() => setIsFormOpen(false)} />}
    </div>
  )
}
