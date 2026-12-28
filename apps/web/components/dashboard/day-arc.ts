import type { XY } from '@/lib/area-path'

/** Something with a time today: a meeting, or a task that is due at an hour. */
export interface DayStop {
  id: string
  title: string
  start: number
  end: number
}

export type SkyPhase = 'dawn' | 'day' | 'dusk' | 'night'

export function skyPhase(hour: number): SkyPhase {
  if (hour >= 5 && hour < 8) return 'dawn'
  if (hour >= 8 && hour < 17) return 'day'
  if (hour >= 17 && hour < 20) return 'dusk'
  return 'night'
}

export interface Arc {
  from: XY
  bend: XY
  to: XY
}

const mix = (a: XY, b: XY, t: number): XY => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

/** Where the arc is after `t` of the day. X moves evenly with time, as the bend is centered. */
export function pointOn({ from, bend, to }: Arc, t: number): XY {
  return mix(mix(from, bend, t), mix(bend, to, t), t)
}

const n = (value: number) => value.toFixed(1)
const path = ({ from, bend, to }: Arc) =>
  `M${n(from[0])} ${n(from[1])}Q${n(bend[0])} ${n(bend[1])} ${n(to[0])} ${n(to[1])}`

/** The whole arc, and the part of it that has already passed. */
export function arcPaths(arc: Arc, t: number) {
  return {
    whole: path(arc),
    passed: path({ from: arc.from, bend: mix(arc.from, arc.bend, t), to: pointOn(arc, t) })
  }
}

/** The hours the arc covers: 6 to midnight, or earlier when something starts earlier. */
export function dayWindow(midnight: number, now: number, stops: DayStop[]) {
  const hour = 3_600_000
  // One that began yesterday sits at the start of the arc instead of stretching it.
  const starts = stops.map((s) => s.start).filter((start) => start >= midnight)
  const earliest = Math.min(now, ...starts)
  const from = Math.min(6, Math.max(0, Math.floor((earliest - midnight) / hour)))
  const start = midnight + from * hour
  const end = midnight + 24 * hour
  return {
    from,
    share: (time: number) => Math.min(1, Math.max(0, (time - start) / (end - start)))
  }
}

/** What is on now, or what comes next. */
export function currentStop(stops: DayStop[], now: number) {
  const sorted = [...stops].sort((a, b) => a.start - b.start)
  // Of two that overlap, the one that began last.
  const running = sorted.filter((s) => s.start <= now && s.end > now).at(-1)
  if (running) return { stop: running, running: true }
  const next = sorted.find((s) => s.start > now)
  return next ? { stop: next, running: false } : null
}

export function untilLabel(start: number, now: number) {
  const minutes = Math.round((start - now) / 60_000)
  if (minutes < 60) return `in ${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest ? `in ${hours}h ${rest}m` : `in ${hours}h`
}
