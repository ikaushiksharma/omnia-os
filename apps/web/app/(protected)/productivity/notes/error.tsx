'use client'

import { Button } from '@repo/ui/components/button'

export default function NotesError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div
      role="alert"
      className="mx-auto grid max-w-md justify-items-center gap-3 px-4 py-16 text-center"
    >
      <p className="font-medium">Something went wrong in Notes.</p>
      <p className="text-sm text-muted-foreground">
        Unsaved text is kept on this device and will be offered back when you reopen the note.
      </p>
      <Button variant="outline" onClick={reset}>
        Try again
      </Button>
    </div>
  )
}
