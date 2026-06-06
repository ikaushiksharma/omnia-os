import { Metadata } from 'next'
import HabitDashboard from '@/components/lifestyle/habit-tracker/habit-dashboard'

export const metadata: Metadata = {
  title: 'Habit Tracker',
  description: 'Track your daily habits and routines'
}

export default function HabitsPage() {
  return (
    <div className="flex flex-col h-full bg-background overflow-hidden relative">
      <HabitDashboard />
    </div>
  )
}
