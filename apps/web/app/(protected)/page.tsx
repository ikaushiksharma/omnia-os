import type { Metadata } from 'next'
import { DashboardView } from '@/components/dashboard/dashboard-view'

export const metadata: Metadata = {
  title: 'Dashboard | Omnia OS',
  description: 'Your unified productivity and lifestyle dashboard.'
}

export default function DashboardPage() {
  return <DashboardView />
}
