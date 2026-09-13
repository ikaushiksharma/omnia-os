import type { Metadata } from 'next'
import { Suspense } from 'react'
import { HabitTrackerView } from '@/components/lifestyle/habit-tracker/habit-tracker-view'
import HabitTrackerLoading from './loading'

export const metadata: Metadata = {
  title: 'Habits | Omnia OS',
  description: 'Track daily habits, streaks and progress.'
}

export default function HabitTrackerPage() {
  // The view reads ?tab= from the URL, which needs a Suspense boundary.
  return (
    <Suspense fallback={<HabitTrackerLoading />}>
      <HabitTrackerView />
    </Suspense>
  )
}
