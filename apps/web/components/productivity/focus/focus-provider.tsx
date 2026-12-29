'use client'

import { focusApi, type LogFocusInput } from '@repo/api-client'
import { toDayKey } from '@repo/core'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useEffectEvent,
  useRef,
  useState
} from 'react'
import { toast } from 'sonner'
import { habitKeys } from '@/components/lifestyle/habit-tracker/habits-keys'
import { useCompleteTasks, useOpenTasks } from '@/components/productivity/todo/use-tasks'
import { readStored, useStored } from '@/lib/hooks/use-stored'
import { everySecond, notify, playChime } from './alerts'
import {
  breakAfter,
  DEFAULT_SETTINGS,
  type FocusSettings,
  type FocusTarget,
  type FocusTimer,
  formatClock,
  msLeft,
  msRun,
  PHASE_LABEL,
  type Phase,
  pauseTimer,
  resumeTimer,
  startTimer
} from './timer-state'

export const timerKey = (userId: string) => `omnia:focus-timer:${userId}`
const NO_ROUNDS = { day: '', count: 0 }
/** Shorter runs are false starts, not work. */
const SHORTEST_LOG_MS = 60_000

interface FocusControls {
  timer: FocusTimer | null
  settings: FocusSettings
  /** Focus sessions finished today in this browser, which decides when a long break is due. */
  rounds: number
  start: (phase: Phase, target: FocusTarget | null, minutes?: number) => void
  pause: () => void
  resume: () => void
  /** Ends early. Focus time so far is still saved. */
  stop: () => void
  updateSettings: (change: Partial<FocusSettings>) => void
}

const FocusContext = createContext<FocusControls | null>(null)

export function useFocus() {
  const context = useContext(FocusContext)
  if (!context) throw new Error('useFocus must be used within FocusProvider')
  return context
}

/** Milliseconds left, updated when the shown second changes. */
export function useMsLeft(timer: FocusTimer): number {
  const read = () => Math.ceil(msLeft(timer, Date.now()) / 1000) * 1000
  const [, setShown] = useState(read)
  const tick = useEffectEvent(() => setShown(read()))
  useEffect(() => {
    if (timer.endsAt === null) return
    const id = setInterval(tick, 250)
    return () => clearInterval(id)
  }, [timer])
  return read()
}

/** Completes the task a session was spent on. */
export function useFinishTask() {
  const { data: open = [] } = useOpenTasks()
  const complete = useCompleteTasks()
  return (id: string) => {
    const task = open.find((t) => t.id === id)
    if (task) complete([task])
  }
}

/** Each session has its own entry so a late response can't erase another tab's work. */
function useSessionLog(userId: string) {
  const prefix = `omnia:focus-pending:${encodeURIComponent(userId)}:`
  const qc = useQueryClient()
  const activeUser = useRef<string | null>(null)
  const sending = useRef(new Set<string>())
  const { mutate } = useMutation({
    mutationFn: (input: LogFocusInput) => {
      if (activeUser.current !== userId) throw new Error('Workspace closed')
      return focusApi.logSession(input)
    },
    retry: (failures) => activeUser.current === userId && failures < 3,
    onSuccess: (_, input) => {
      // The API also acknowledges a duplicate if the original response was lost.
      try {
        localStorage.removeItem(prefix + input.id)
      } catch {
        // Replaying the same ID later is safe.
      }
      toast.dismiss(prefix + input.id)
      qc.invalidateQueries({ queryKey: ['focus'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      if (input.habitId) qc.invalidateQueries({ queryKey: habitKeys.all })
    },
    onError: (_, input) => {
      if (activeUser.current !== userId) return
      toast.error("Couldn't save your focus time", {
        id: prefix + input.id,
        duration: Number.POSITIVE_INFINITY,
        action: { label: 'Try again', onClick: () => send(input) }
      })
    },
    onSettled: (_, __, input) => {
      sending.current.delete(input.id)
    }
  })

  function send(input: LogFocusInput) {
    if (activeUser.current !== userId || sending.current.has(input.id)) return
    sending.current.add(input.id)
    mutate(input)
  }

  const retryPending = useEffectEvent(() => {
    let keys: string[]
    try {
      keys = Object.keys(localStorage)
    } catch {
      return
    }
    for (const key of keys) {
      if (!key.startsWith(prefix)) continue
      const input = readStored<LogFocusInput | null>(key, null)
      if (input && key === prefix + input.id) send(input)
    }
  })

  useEffect(() => {
    activeUser.current = userId
    retryPending()
    window.addEventListener('online', retryPending)
    return () => {
      activeUser.current = null
      window.removeEventListener('online', retryPending)
    }
  }, [userId])

  return function save(done: FocusTimer, endedAt: number, completed: boolean) {
    const target = done.target
    const input: LogFocusInput = {
      id: done.id,
      startedAt: new Date(done.startedAt).toISOString(),
      endedAt: new Date(endedAt).toISOString(),
      durationSeconds: Math.round(msRun(done, endedAt) / 1000),
      completed,
      taskId: target?.type === 'task' ? target.id : undefined,
      habitId: target?.type === 'habit' ? target.id : undefined,
      today: toDayKey(new Date(endedAt))
    }
    try {
      localStorage.setItem(prefix + input.id, JSON.stringify(input))
    } catch {
      toast.error('Browser storage is unavailable. Keep this tab open until your time is saved.', {
        id: prefix + input.id
      })
    }
    send(input)
  }
}

/** The one timer. It lives in the browser, so changing page or reloading never loses it. */
export function FocusProvider({ children, userId }: { children: ReactNode; userId: string }) {
  const key = timerKey(userId)
  const [timer, setTimer] = useStored<FocusTimer | null>(key, null)
  const [settings, setSettings] = useStored(`omnia:focus-settings:${userId}`, DEFAULT_SETTINGS)
  const [roundsOn, setRoundsOn] = useStored(`omnia:focus-rounds:${userId}`, NO_ROUNDS)
  const finishTask = useFinishTask()
  const save = useSessionLog(userId)

  const finishIfDue = useEffectEvent(() => {
    // Read fresh: another tab may have finished this session a moment ago.
    const due = readStored<FocusTimer | null>(key, null)
    if (!due?.endsAt || due.endsAt > Date.now()) return
    const { endsAt, phase, target } = due
    // Reached zero while the browser was closed or asleep: save it, but don't carry on as if live.
    const live = Date.now() - endsAt < 60_000
    if (live && settings.sound) playChime()

    if (phase !== 'work') {
      setTimer(null)
      if (live) announce('Break over', 'Ready for the next one?')
      return
    }

    const day = toDayKey(new Date(endsAt))
    const count = (roundsOn.day === day ? roundsOn.count : 0) + 1
    const next = breakAfter(count)
    save(due, endsAt, true)
    setTimer(
      live && settings.autoBreak ? startTimer(next, settings[next], target, Date.now()) : null
    )
    setRoundsOn({ day, count })
    announce(
      'Focus session done',
      live && settings.autoBreak ? `${PHASE_LABEL[next]} started.` : 'Time for a break.',
      target
    )
  })

  function announce(title: string, body: string, target?: FocusTarget | null) {
    if (settings.notify && document.hidden) void notify(title, body)
    toast.success(title, {
      description: target ? target.title : body,
      duration: 15_000,
      action:
        target?.type === 'task'
          ? { label: 'Mark task done', onClick: () => finishTask(target.id) }
          : undefined
    })
  }

  const running = timer !== null && timer.endsAt !== null
  useEffect(() => {
    if (!running) return
    finishIfDue()
    return everySecond(finishIfDue)
  }, [running])

  function stop() {
    if (!timer) return
    const now = Date.now()
    if (timer.phase === 'work' && msRun(timer, now) >= SHORTEST_LOG_MS) save(timer, now, false)
    setTimer(null)
  }

  const value: FocusControls = {
    timer,
    settings,
    rounds: roundsOn.day === toDayKey(new Date()) ? roundsOn.count : 0,
    start: (phase, target, minutes) => {
      if (timer?.phase === 'work') {
        toast.info('A focus session is already running. Stop it first.')
        return
      }
      setTimer(startTimer(phase, minutes ?? settings[phase], target, Date.now()))
    },
    pause: () => timer && setTimer(pauseTimer(timer, Date.now())),
    resume: () => timer && setTimer(resumeTimer(timer, Date.now())),
    stop,
    updateSettings: (change) => setSettings({ ...settings, ...change })
  }

  return (
    <FocusContext.Provider value={value}>
      {children}
      {timer && running && <TabTitle timer={timer} />}
    </FocusContext.Provider>
  )
}

const COUNTDOWN = /^\d+:\d\d · /

/** Puts the countdown in front of the page's title, so it shows on the browser tab. */
function TabTitle({ timer }: { timer: FocusTimer }) {
  const left = useMsLeft(timer)
  useEffect(() => {
    document.title = `${formatClock(left)} · ${document.title.replace(COUNTDOWN, '')}`
    return () => {
      document.title = document.title.replace(COUNTDOWN, '')
    }
  }, [left])
  return null
}
