import type { Metadata } from 'next'
import { HabitDetailView } from '@/components/lifestyle/habit-tracker/habit-detail-view'

export const metadata: Metadata = { title: 'Habit | Omnia OS' }

export default async function HabitDetailPage({
  params
}: {
  params: Promise<{ habitId: string }>
}) {
  const { habitId } = await params
  return <HabitDetailView habitId={habitId} />
}
