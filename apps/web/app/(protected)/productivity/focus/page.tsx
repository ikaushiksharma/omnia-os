import { PageHeader, pageGutter } from '@repo/ui/components/page-header'
import type { Metadata } from 'next'
import { PomodoroTimer } from '@/components/productivity/focus/pomodoro-timer'

export const metadata: Metadata = {
  title: 'Focus',
  description: 'Pomodoro timer to keep you focused.'
}

export default function FocusPage() {
  return (
    <>
      <PageHeader title="Focus" description="Work in focused blocks, with short breaks between." />
      <div className={`${pageGutter} pb-10`}>
        <PomodoroTimer />
      </div>
    </>
  )
}
