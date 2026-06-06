'use client'

import { Plus } from 'lucide-react'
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
  const fetchHabits = useHabitStore((state) => state.fetchHabits)

  // Wait until mounted to prevent hydration errors from Date logic
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setSelectedDate(getLocalDateString(new Date()))
    setMounted(true)
    fetchHabits()
  }, [fetchHabits])

  if (!mounted) return null

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-zinc-950 px-4 py-6 md:p-8 max-w-4xl mx-auto w-full">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Habits
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Consistency is key</p>
        </div>
        <div className="flex items-center space-x-3">
          <NotificationSettings />
          <button
            onClick={() => setIsFormOpen(true)}
            className="flex items-center justify-center bg-slate-900 dark:bg-slate-50 text-white dark:text-slate-900 rounded-full w-10 h-10 hover:opacity-90 transition-opacity shadow-sm"
          >
            <Plus size={20} />
          </button>
        </div>
      </div>

      <DateSelector selectedDate={selectedDate} onSelectDate={setSelectedDate} />

      <div className="flex-1 overflow-y-auto mt-6 pb-20 no-scrollbar">
        <HabitList selectedDate={selectedDate} />
      </div>

      {isFormOpen && <HabitForm onClose={() => setIsFormOpen(false)} />}
    </div>
  )
}
