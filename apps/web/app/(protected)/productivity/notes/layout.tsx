import type { Metadata } from 'next'
import { Suspense } from 'react'
import { NotesShell } from '@/components/productivity/notes/notes-shell'
import NotesLoading from './loading'

export const metadata: Metadata = { title: 'Notes | Omnia OS' }

export default function NotesLayout({ children }: { children: React.ReactNode }) {
  // The shell reads the list context from the URL (useSearchParams), which needs Suspense.
  return (
    <Suspense fallback={<NotesLoading />}>
      <NotesShell>{children}</NotesShell>
    </Suspense>
  )
}
