'use client'

import { Button } from '@repo/ui/components/button'

export default function HabitTrackerError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div
      role="alert"
      className="mx-auto grid max-w-md justify-items-center gap-3 px-4 py-16 text-center"
    >
      <p className="font-medium">Something went wrong loading your habits.</p>
      <p className="text-sm text-muted-foreground">
        Your data is safe — this is a display problem.
      </p>
      <Button variant="outline" onClick={reset}>
        Try again
      </Button>
    </div>
  )
}
