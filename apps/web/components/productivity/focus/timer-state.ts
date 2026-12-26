export type Phase = 'work' | 'short_break' | 'long_break'

/** What a session is spent on. */
export interface FocusTarget {
  type: 'task' | 'habit'
  id: string
  title: string
}

export interface FocusTimer {
  id: string
  phase: Phase
  lengthMs: number
  startedAt: number
  /** When it will reach zero, or null while paused. */
  endsAt: number | null
  /** Time left when it was last paused. Only meaningful while paused. */
  pausedMsLeft: number
  target: FocusTarget | null
}

export interface FocusSettings {
  /** Minutes. */
  work: number
  short_break: number
  long_break: number
  autoBreak: boolean
  dailyGoal: number
  sound: boolean
  notify: boolean
}

export const DEFAULT_SETTINGS: FocusSettings = {
  work: 25,
  short_break: 5,
  long_break: 15,
  autoBreak: true,
  dailyGoal: 120,
  sound: true,
  notify: false
}

export const PHASE_LABEL: Record<Phase, string> = {
  work: 'Focus',
  short_break: 'Short break',
  long_break: 'Long break'
}

/** Focus sessions before a long break. */
export const ROUNDS = 4

export function startTimer(
  phase: Phase,
  minutes: number,
  target: FocusTarget | null,
  now: number
): FocusTimer {
  const lengthMs = minutes * 60_000
  return {
    id: crypto.randomUUID(),
    phase,
    lengthMs,
    startedAt: now,
    endsAt: now + lengthMs,
    pausedMsLeft: lengthMs,
    target
  }
}

export function msLeft(timer: FocusTimer, now: number): number {
  return timer.endsAt === null ? timer.pausedMsLeft : Math.max(0, timer.endsAt - now)
}

/** Time the timer actually ran. Pauses don't count. */
export function msRun(timer: FocusTimer, now: number): number {
  return timer.lengthMs - msLeft(timer, now)
}

export function pauseTimer(timer: FocusTimer, now: number): FocusTimer {
  return { ...timer, pausedMsLeft: msLeft(timer, now), endsAt: null }
}

export function resumeTimer(timer: FocusTimer, now: number): FocusTimer {
  return { ...timer, endsAt: now + msLeft(timer, now) }
}

export function breakAfter(completedSessions: number): Phase {
  return completedSessions % ROUNDS === 0 ? 'long_break' : 'short_break'
}

export function formatClock(ms: number): string {
  const seconds = Math.ceil(ms / 1000)
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}
