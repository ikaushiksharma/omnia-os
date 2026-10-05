'use client'

import { ErrorState } from '@repo/ui/components/state'

export default function NotesError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="grid h-full place-items-center p-4">
      <ErrorState
        title="Something went wrong in Notes"
        description="Unsaved text is kept on this device and will be offered back when you reopen the note."
        onRetry={reset}
      />
    </div>
  )
}
