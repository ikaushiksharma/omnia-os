'use client'

import type { SessionType } from '@repo/api-client'
import { focusApi, tasksApi } from '@repo/api-client'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@repo/ui/components/alert-dialog'
import { Button } from '@repo/ui/components/button'
import { IconSwap } from '@repo/ui/components/icon-swap'
import { Label } from '@repo/ui/components/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@repo/ui/components/select'
import { Skeleton } from '@repo/ui/components/skeleton'
import { ErrorState } from '@repo/ui/components/state'
import { Tabs, TabsList, TabsTrigger } from '@repo/ui/components/tabs'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pause, Play, Square } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

const DURATIONS: Record<SessionType, number> = {
  work: 25 * 60,
  short_break: 5 * 60,
  long_break: 15 * 60
}

const SESSION_LABELS: Record<SessionType, string> = {
  work: 'Focus',
  short_break: 'Short break',
  long_break: 'Long break'
}

const SESSION_TYPES = Object.keys(DURATIONS) as SessionType[]
const NO_TASK = 'none'
const RADIUS = 54
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

/** Remaining time is derived from a wall-clock deadline so background tabs don't drift. */
function useCountdown(endsAt: number | null) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (endsAt === null) return
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [endsAt])
  return endsAt === null ? null : Math.max(0, Math.ceil((endsAt - now) / 1000))
}

export function PomodoroTimer() {
  const queryClient = useQueryClient()
  const [sessionType, setSessionType] = useState<SessionType>('work')
  const [selectedTaskId, setSelectedTaskId] = useState<string>(NO_TASK)
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
  const [endsAt, setEndsAt] = useState<number | null>(null)
  const [pausedRemaining, setPausedRemaining] = useState(DURATIONS.work)
  const [confirmStop, setConfirmStop] = useState(false)
  const finishingRef = useRef(false)

  const running = endsAt !== null
  const countdown = useCountdown(endsAt)
  // pausedRemaining holds the value at start/resume, so it caps a stale first tick.
  const remaining = countdown === null ? pausedRemaining : Math.min(countdown, pausedRemaining)
  const isActive = running || activeSessionId !== null

  // Same call and key as My Day, so the two views share one cache entry.
  const { data: tasks = [] } = useQuery({
    queryKey: ['my-day'],
    queryFn: tasksApi.getMyDay
  })

  const {
    data: stats,
    isLoading: statsLoading,
    isError: statsError,
    refetch: refetchStats
  } = useQuery({
    queryKey: ['focus-daily-stats'],
    queryFn: focusApi.getDailyStats,
    refetchInterval: 60_000
  })

  const { mutate: startSession, isPending: starting } = useMutation({
    mutationFn: (type: SessionType) =>
      focusApi.start(type, selectedTaskId === NO_TASK ? undefined : selectedTaskId),
    onSuccess: (data) => setActiveSessionId(data.id),
    onError: () => {
      setEndsAt(null)
      setPausedRemaining(DURATIONS[sessionType])
      toast.error("Couldn't start the session. Try again.")
    }
  })

  const { mutate: endSession } = useMutation({
    mutationFn: (id: string) => focusApi.end(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['focus-daily-stats'] })
      queryClient.invalidateQueries({ queryKey: ['focus-history'] })
    },
    onError: () => toast.error("Couldn't save the session.")
  })

  const reset = useCallback(
    (type: SessionType) => {
      setEndsAt(null)
      setPausedRemaining(DURATIONS[type])
      if (activeSessionId) {
        endSession(activeSessionId)
        setActiveSessionId(null)
      }
    },
    [activeSessionId, endSession]
  )

  // Completion: runs once when the deadline passes, outside any state updater.
  useEffect(() => {
    if (countdown !== 0) {
      finishingRef.current = false
      return
    }
    if (finishingRef.current) return
    finishingRef.current = true
    reset(sessionType)
    toast.success(`${SESSION_LABELS[sessionType]} session complete`)
  }, [countdown, reset, sessionType])

  // Show the countdown in the tab title while a session is active.
  useEffect(() => {
    if (!isActive) return
    const original = document.title
    return () => {
      document.title = original
    }
  }, [isActive])

  useEffect(() => {
    if (!isActive) return
    document.title = `${formatTime(remaining)}${running ? '' : ' (paused)'} · ${SESSION_LABELS[sessionType]}`
  }, [isActive, remaining, running, sessionType])

  function changeType(type: SessionType) {
    if (isActive) return
    setSessionType(type)
    setPausedRemaining(DURATIONS[type])
  }

  function handleStart() {
    setEndsAt(Date.now() + pausedRemaining * 1000)
    startSession(sessionType)
  }

  function handlePause() {
    setPausedRemaining(remaining)
    setEndsAt(null)
  }

  function handleResume() {
    setEndsAt(Date.now() + pausedRemaining * 1000)
  }

  const progress = 1 - remaining / DURATIONS[sessionType]

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <section
        aria-label="Timer"
        className="flex flex-col items-center gap-6 rounded-2xl border bg-card shadow-xs px-4 py-6 sm:px-6"
      >
        <Tabs value={sessionType} onValueChange={(v) => changeType(v as SessionType)}>
          <TabsList aria-label="Session type">
            {SESSION_TYPES.map((type) => (
              <TabsTrigger key={type} value={type} disabled={isActive}>
                {SESSION_LABELS[type]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="relative size-56 sm:size-64">
          <svg className="size-full -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
            <circle
              cx="60"
              cy="60"
              r={RADIUS}
              fill="none"
              strokeWidth="5"
              className="stroke-muted"
            />
            <circle
              cx="60"
              cy="60"
              r={RADIUS}
              fill="none"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
              className="stroke-primary transition-[stroke-dashoffset] duration-300 ease-linear motion-reduce:transition-none"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
            <span
              className="text-5xl font-semibold tracking-tight tabular-nums sm:text-6xl"
              role="timer"
              aria-label={`${Math.floor(remaining / 60)} minutes ${remaining % 60} seconds left`}
            >
              {formatTime(remaining)}
            </span>
            <span className="text-xs text-muted-foreground">
              {isActive && !running ? 'Paused' : SESSION_LABELS[sessionType]}
            </span>
          </div>
        </div>

        {sessionType === 'work' && (
          <div className="w-full space-y-2">
            <Label htmlFor="focus-task" className="text-xs text-muted-foreground">
              Working on
            </Label>
            <Select value={selectedTaskId} onValueChange={setSelectedTaskId} disabled={isActive}>
              <SelectTrigger id="focus-task" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_TASK}>No task</SelectItem>
                {tasks.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="flex w-full gap-2">
          <Button
            size="lg"
            variant={running ? 'outline' : 'default'}
            onClick={running ? handlePause : isActive ? handleResume : handleStart}
            disabled={starting && !running}
            className="flex-1"
          >
            <IconSwap
              active={running}
              activeIcon={<Pause className="size-4" />}
              inactiveIcon={<Play className="size-4" />}
            />
            {running ? 'Pause' : isActive ? 'Resume' : 'Start'}
          </Button>
          {isActive && (
            <Button
              size="icon-lg"
              variant="outline"
              onClick={() => setConfirmStop(true)}
              disabled={starting}
              aria-label="Stop session"
            >
              <Square />
            </Button>
          )}
        </div>
      </section>

      <section aria-labelledby="focus-today" className="rounded-2xl border bg-card shadow-xs p-4">
        <h2 id="focus-today" className="mb-3 text-sm font-medium">
          Today
        </h2>
        {statsLoading ? (
          <div className="grid grid-cols-3 gap-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-12 rounded-lg" />
            ))}
          </div>
        ) : statsError || !stats ? (
          <ErrorState compact title="Couldn't load today's stats" onRetry={() => refetchStats()} />
        ) : (
          <dl className="grid grid-cols-3 gap-3">
            {[
              { label: 'Pomodoros', value: stats.completedPomodoros },
              { label: 'Minutes', value: Math.floor(stats.totalFocusSeconds / 60) },
              { label: 'Sessions', value: stats.sessionCount }
            ].map((s) => (
              <div key={s.label} className="rounded-lg bg-surface-sunken px-3 py-2.5">
                <dd className="text-xl font-semibold tabular-nums">{s.value}</dd>
                <dt className="text-xs text-muted-foreground">{s.label}</dt>
              </div>
            ))}
          </dl>
        )}
      </section>

      <AlertDialog open={confirmStop} onOpenChange={setConfirmStop}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>End this session early?</AlertDialogTitle>
            <AlertDialogDescription>
              The time so far is logged, but it won't count as a full pomodoro.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep going</AlertDialogCancel>
            <AlertDialogAction onClick={() => reset(sessionType)}>End session</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
