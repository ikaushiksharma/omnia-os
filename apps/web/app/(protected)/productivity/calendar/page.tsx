import type { Metadata } from 'next'
import { CalendarView } from '@/components/productivity/calendar/calendar-view'

export const metadata: Metadata = {
  title: 'Calendar'
}

export default function CalendarPage() {
  return <CalendarView />
}
