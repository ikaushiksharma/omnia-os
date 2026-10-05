'use client'

import { ErrorState } from '@repo/ui/components/state'

export default function HabitTrackerError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <ErrorState
        title="Something went wrong loading your habits"
        description="Your data is safe. This is a display problem."
        onRetry={reset}
      />
    </div>
  )
}
