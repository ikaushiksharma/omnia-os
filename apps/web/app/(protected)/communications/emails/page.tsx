import type { Metadata } from 'next'
import { Suspense } from 'react'
import { EmailsView } from '@/components/communications/emails-view'

export const metadata: Metadata = {
  title: 'Email | Omnia OS',
  description: 'Read, triage and reply to your email.'
}

export default function EmailsPage() {
  // The view reads ?thread= from the URL, which needs a Suspense boundary.
  return (
    <Suspense>
      <EmailsView />
    </Suspense>
  )
}
