'use client'

import type { SessionType } from '@repo/api-client'
import { focusApi, tasksApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Card, CardContent, CardHeader, CardTitle } from '@repo/ui/components/card'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Coffee, Pause, Play, Square, Timer } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

const DURATIONS: Record<SessionType, number> = {
  work: 25 * 60,
  short_break: 5 * 60,
  long_break: 15 * 60
}

const SESSION_LABELS: Record<SessionType, string> = {
  work: 'Focus',
  short_break: 'Short Break',
  long_break: 'Long Break'
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function PomodoroTimer() {
  const queryClient = useQueryClient()
  const [sessionType, setSessionType] = useState<SessionType>('work')
  const [selectedTaskId, setSelectedTaskId] = useState<string>('')
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
  const [secondsLeft, setSecondsLeft] = useState(DURATIONS.work)
  const [running, setRunning] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const { data: tasks = [] } = useQuery({
    queryKey: ['todo-tasks'],
    queryFn: () => tasksApi.getMyDay()
  })

  const { data: stats } = useQuery({
    queryKey: ['focus-daily-stats'],
    queryFn: focusApi.getDailyStats,
    refetchInterval: 60_000
  })

  const { mutate: startSession } = useMutation({
    mutationFn: () => focusApi.start(sessionType, selectedTaskId || undefined),
    onSuccess: (data) => {
      setActiveSessionId(data.id)
    },
    onError: () => toast.error('Failed to start session')
  })

  const { mutate: endSession } = useMutation({
    mutationFn: (id: string) => focusApi.end(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['focus-daily-stats'] })
      queryClient.invalidateQueries({ queryKey: ['focus-history'] })
    }
  })

  const stopTimer = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    intervalRef.current = null
    setRunning(false)
    if (activeSessionId) {
      endSession(activeSessionId)
      setActiveSessionId(null)
    }
    setSecondsLeft(DURATIONS[sessionType])
  }, [activeSessionId, endSession, sessionType])

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setSecondsLeft((s) => {
          if (s <= 1) {
            stopTimer()
            toast.success(`${SESSION_LABELS[sessionType]} session complete!`)
            return DURATIONS[sessionType]
          }
          return s - 1
        })
      }, 1000)
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [running, sessionType, stopTimer])

  // Reset timer when session type changes
  useEffect(() => {
    setSecondsLeft(DURATIONS[sessionType])
    setRunning(false)
    if (intervalRef.current) clearInterval(intervalRef.current)
  }, [sessionType])

  function handleStart() {
    startSession()
    setRunning(true)
  }

  function handlePause() {
    setRunning(false)
  }

  function handleResume() {
    setRunning(true)
  }

  function handleStop() {
    stopTimer()
  }

  const progress = 1 - secondsLeft / DURATIONS[sessionType]
  const circumference = 2 * Math.PI * 54

  return (
    <div className="max-w-sm mx-auto space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Timer className="size-4 text-primary" />
            Focus Timer
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Session type tabs */}
          <div className="flex gap-1 rounded-lg bg-muted/40 p-1">
            {(Object.keys(DURATIONS) as SessionType[]).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => !running && setSessionType(type)}
                disabled={running}
                className={`flex-1 text-xs rounded-md py-1.5 font-medium transition-colors ${
                  sessionType === type
                    ? 'bg-background shadow text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {SESSION_LABELS[type]}
              </button>
            ))}
          </div>

          {/* Circular timer */}
          <div className="flex justify-center">
            <div className="relative h-36 w-36">
              <svg
                className="h-full w-full -rotate-90"
                viewBox="0 0 120 120"
                aria-label="Timer progress"
              >
                <circle
                  cx="60"
                  cy="60"
                  r="54"
                  fill="none"
                  stroke="hsl(var(--muted))"
                  strokeWidth="8"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="54"
                  fill="none"
                  stroke="hsl(var(--primary))"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={circumference * (1 - progress)}
                  className="transition-all duration-1000"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold tabular-nums">{formatTime(secondsLeft)}</span>
                <span className="text-[10px] text-muted-foreground">
                  {sessionType === 'work' ? 'Focus' : 'Break'}
                </span>
              </div>
            </div>
          </div>

          {/* Task selector */}
          {sessionType === 'work' && (
            <select
              value={selectedTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              disabled={running}
              className="w-full text-xs border border-border/40 rounded-lg px-3 py-2 bg-transparent focus:outline-none focus:border-primary/40"
            >
              <option value="">No task selected</option>
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          )}

          {/* Controls */}
          <div className="flex gap-2 justify-center">
            {!running && !activeSessionId && (
              <Button onClick={handleStart} className="flex-1 gap-2">
                <Play className="size-4" /> Start
              </Button>
            )}
            {running && (
              <>
                <Button variant="outline" onClick={handlePause} className="flex-1 gap-2">
                  <Pause className="size-4" /> Pause
                </Button>
                <Button variant="outline" onClick={handleStop} size="icon">
                  <Square className="size-4" />
                </Button>
              </>
            )}
            {!running && activeSessionId && (
              <>
                <Button onClick={handleResume} className="flex-1 gap-2">
                  <Play className="size-4" /> Resume
                </Button>
                <Button variant="outline" onClick={handleStop} size="icon">
                  <Square className="size-4" />
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Daily stats */}
      {stats && (
        <Card>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-2 mb-3">
              <Coffee className="size-4 text-muted-foreground" />
              <span className="text-sm font-medium">Today</span>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <p className="text-xl font-bold">{stats.completedPomodoros}</p>
                <p className="text-[10px] text-muted-foreground">Pomodoros</p>
              </div>
              <div>
                <p className="text-xl font-bold">{Math.floor(stats.totalFocusSeconds / 60)}</p>
                <p className="text-[10px] text-muted-foreground">Minutes</p>
              </div>
              <div>
                <p className="text-xl font-bold">{stats.sessionCount}</p>
                <p className="text-[10px] text-muted-foreground">Sessions</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
