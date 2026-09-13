import { redirect } from 'next/navigation'

/** Old URL — analytics is now the Insights tab. */
export default function LegacyHabitAnalytics() {
  redirect('/lifestyle/habit-tracker?tab=insights')
}
