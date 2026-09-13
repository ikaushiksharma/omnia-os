import { redirect } from 'next/navigation'

/** Old URL — the tracker is now a single page with tabs. */
export default function LegacyHabitDashboard() {
  redirect('/lifestyle/habit-tracker')
}
