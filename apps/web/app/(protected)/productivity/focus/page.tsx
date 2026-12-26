import { PageHeader, pageGutter } from '@repo/ui/components/page-header'
import type { Metadata } from 'next'
import { FocusView } from '@/components/productivity/focus/focus-view'

export const metadata: Metadata = {
  title: 'Focus',
  description: 'Work in focused blocks, with short breaks between.'
}

export default function FocusPage() {
  return (
    <>
      <PageHeader title="Focus" description="Work in focused blocks, with short breaks between." />
      <div className={`${pageGutter} pb-10`}>
        <FocusView />
      </div>
    </>
  )
}
