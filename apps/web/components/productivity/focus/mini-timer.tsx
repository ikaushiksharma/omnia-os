'use client'

import { Button } from '@repo/ui/components/button'
import { Pause, Play } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useFocus, useMsLeft } from './focus-provider'
import { type FocusTimer, formatClock, PHASE_LABEL } from './timer-state'

const FOCUS_PATH = '/productivity/focus'

/** The running timer, in the header of every page but its own. */
export function MiniTimer() {
  const { timer } = useFocus()
  const pathname = usePathname()
  if (!timer || pathname === FOCUS_PATH) return null
  return <Running timer={timer} />
}

function Running({ timer }: { timer: FocusTimer }) {
  const { pause, resume } = useFocus()
  const left = useMsLeft(timer)
  const paused = timer.endsAt === null
  const label = timer.phase === 'work' ? timer.target?.title : PHASE_LABEL[timer.phase]

  return (
    <div className="flex h-8 min-w-0 items-center rounded-lg border bg-card">
      <Link
        href={FOCUS_PATH}
        aria-label={`${paused ? 'Paused, ' : ''}${formatClock(left)} left. Open Focus`}
        className="flex min-w-0 items-center gap-2 rounded-l-lg px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="font-medium tabular-nums">{formatClock(left)}</span>
        {label && (
          <span className="hidden max-w-40 truncate text-xs text-muted-foreground lg:block">
            {label}
          </span>
        )}
      </Link>
      <Button
        variant="ghost"
        size="icon-xs"
        className="mr-0.5 text-muted-foreground"
        onClick={paused ? resume : pause}
        aria-label={paused ? 'Resume timer' : 'Pause timer'}
      >
        {paused ? <Play /> : <Pause />}
      </Button>
    </div>
  )
}
