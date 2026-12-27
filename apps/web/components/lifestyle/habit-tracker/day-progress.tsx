'use client'

import type { HabitDay } from '@repo/api-client'
import { Progress } from '@repo/ui/components/progress'
import { PartyPopper } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

/** The day's total. Finishing the last habit gets a short pop; opening a finished day doesn't. */
export function DayProgress({ day }: { day: HabitDay }) {
  const { summary, date, today } = day
  const allDone = summary.total > 0 && summary.done === summary.total
  const [justFinished, setJustFinished] = useState(false)
  const before = useRef({ date, allDone })

  useEffect(() => {
    const wasOpen = before.current.date === date && !before.current.allDone
    setJustFinished(allDone && wasOpen)
    before.current = { date, allDone }
  }, [date, allDone])

  if (summary.total === 0) return null
  const pct = Math.round((summary.done / summary.total) * 100)

  return (
    <div className="flex items-center gap-3 border-t pt-3">
      <p className="flex shrink-0 items-center gap-1.5 text-sm font-medium" aria-live="polite">
        {allDone && (
          <span className="relative flex text-[var(--viz-good)]" aria-hidden>
            {justFinished && (
              <span className="absolute inset-0 rounded-full bg-current opacity-50 motion-safe:animate-[ping_700ms_ease-out_forwards] motion-reduce:hidden" />
            )}
            <PartyPopper
              className={
                justFinished
                  ? 'size-4 motion-safe:animate-in motion-safe:duration-300 motion-safe:zoom-in-50'
                  : 'size-4'
              }
            />
          </span>
        )}
        {allDone
          ? date === today
            ? 'All done for today'
            : 'Everything was done'
          : `${summary.done} of ${summary.total} done`}
      </p>
      <Progress value={pct} indicatorClassName="bg-[var(--viz-good)]" aria-label={`${pct}% done`} />
    </div>
  )
}
