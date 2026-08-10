import type { Metadata } from 'next'
import { PomodoroTimer } from '@/components/productivity/focus/pomodoro-timer'

export const metadata: Metadata = {
  title: 'Focus — Omnia OS',
  description: 'Pomodoro timer to keep you focused.'
}

export default function FocusPage() {
  return (
    <div className="p-6">
      <h1 className="text-xl font-bold mb-6">Focus</h1>
      <PomodoroTimer />
    </div>
  )
}
