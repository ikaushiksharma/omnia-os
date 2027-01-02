import { type DayKey, isDayKey } from '@repo/core'

/** Accepts any zone the runtime's ICU data knows (`Europe/Berlin`, `Asia/Kolkata`, `UTC`, …). */
export function isValidTimeZone(tz: unknown): tz is string {
  if (typeof tz !== 'string' || !tz) return false
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

export function resolveTimeZone(tz: string | null | undefined): string {
  return isValidTimeZone(tz) ? tz : 'UTC'
}

const partsFormatters = new Map<string, Intl.DateTimeFormat>()

function zonedParts(now: Date, tz: string): Record<string, string> {
  let fmt = partsFormatters.get(tz)
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23'
    })
    partsFormatters.set(tz, fmt)
  }
  const out: Record<string, string> = {}
  for (const p of fmt.formatToParts(now)) out[p.type] = p.value
  return out
}

/** The calendar date it currently is in `tz` (UTC when the zone is unknown). */
export function todayFor(tz: string | null | undefined, now = new Date()): DayKey {
  const p = zonedParts(now, resolveTimeZone(tz))
  return `${p.year}-${p.month}-${p.day}`
}

function utcOffsetMs(tz: string, at: number): number {
  const name = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'longOffset' })
    .formatToParts(at)
    .find((p) => p.type === 'timeZoneName')?.value
  const m = /GMT([+-])(\d{2}):(\d{2})/.exec(name ?? '')
  if (!m) return 0
  return (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) * 60_000
}

/** The instant `day` begins in `tz`. */
export function dayStartIn(tz: string | null | undefined, day: DayKey): Date {
  const zone = resolveTimeZone(tz)
  const utc = Date.parse(`${day}T00:00:00Z`)
  // The second pass uses the offset at the found instant, which matters on DST changeover days.
  return new Date(utc - utcOffsetMs(zone, utc - utcOffsetMs(zone, utc)))
}

/** The current local hour in `tz` as `HH:00`, the format reminder times are stored in. */
export function localHourFor(tz: string | null | undefined, now = new Date()): string {
  const p = zonedParts(now, resolveTimeZone(tz))
  return `${p.hour === '24' ? '00' : p.hour}:00`
}

/**
 * Whether a daily message set for `hour` (`HH:00`) should go out now. The hourly job can run late,
 * so it may still be sent a few hours after; later than that it would only be confusing.
 */
export function isDueAt(hour: string, tz: string | null | undefined, now = new Date()): boolean {
  const hoursLate = Number.parseInt(localHourFor(tz, now), 10) - Number.parseInt(hour, 10)
  return hoursLate >= 0 && hoursLate <= 3
}

export function parseDayKeyOrNull(value: unknown): DayKey | null {
  return isDayKey(value) ? value : null
}
