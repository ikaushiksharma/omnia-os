'use client'

import { BarChart3, Bell, Loader2, Plus } from 'lucide-react'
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

      {/* Habits List */}
      <div className="flex-1 overflow-y-auto no-scrollbar pb-8">
        <HabitList selectedDate={selectedDate} />
      </div>

      {/* New Habit Form Modal */}
      {isFormOpen && <HabitForm onClose={() => setIsFormOpen(false)} />}
    </div>
  )
}
