import { Metadata } from 'next'
import HabitDashboard from '@/components/lifestyle/habit-tracker/habit-dashboard'

export const metadata: Metadata = {
  title: 'Habit Tracker | Omnia OS',
  description: 'Track your daily habits and routines'
}

export default function HabitsPage() {
  return <HabitDashboard />
}
