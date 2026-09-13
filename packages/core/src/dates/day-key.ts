/**
 * A calendar day as `YYYY-MM-DD`, with no time and no zone.
 *
 * Every habit date in the system is one of these. Arithmetic runs on UTC midnights internally,
 * which has no DST, so adding a day always lands on the next calendar day — the bug class of
 * `date.getTime() + 86_400_000` crossing a fall-back hour cannot happen here.
 */
export type DayKey = string

const DAY_KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/
const MS_PER_DAY = 86_400_000

function toUtcMs(key: DayKey): number {
  const m = DAY_KEY_RE.exec(key)
  if (!m) throw new RangeError(`Invalid day key: ${key}`)
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
}

function fromUtcMs(ms: number): DayKey {
  const d = new Date(ms)
  const y = d.getUTCFullYear()
  const m = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day = String(d.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** True for a well-formed, real calendar date (`2026-02-30` is rejected). */
export function isDayKey(value: unknown): value is DayKey {
  if (typeof value !== 'string') return false
  const m = DAY_KEY_RE.exec(value)
  if (!m) return false
  return fromUtcMs(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))) === value
}

/** The wall-clock date of `date` in the runtime's local zone (the browser's, on the client). */
export function toDayKey(date: Date): DayKey {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** A local-midnight `Date` for display formatting (e.g. with date-fns `format`). */
export function dayKeyToLocalDate(key: DayKey): Date {
  const m = DAY_KEY_RE.exec(key)
  if (!m) throw new RangeError(`Invalid day key: ${key}`)
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
}

export function addDaysKey(key: DayKey, days: number): DayKey {
  return fromUtcMs(toUtcMs(key) + days * MS_PER_DAY)
}

/** Whole days from `b` to `a` (`a - b`). */
export function diffDaysKey(a: DayKey, b: DayKey): number {
  return Math.round((toUtcMs(a) - toUtcMs(b)) / MS_PER_DAY)
}

/** 0 = Sunday … 6 = Saturday, matching `Date#getDay`. */
export function weekdayOf(key: DayKey): number {
  return new Date(toUtcMs(key)).getUTCDay()
}

/** The first day of the week containing `key`. Weeks start on Monday by default. */
export function startOfWeekKey(key: DayKey, weekStartsOn: 0 | 1 = 1): DayKey {
  const offset = (weekdayOf(key) - weekStartsOn + 7) % 7
  return addDaysKey(key, -offset)
}

export function startOfMonthKey(key: DayKey): DayKey {
  return `${key.slice(0, 7)}-01`
}

export function endOfMonthKey(key: DayKey): DayKey {
  return addDaysKey(addMonthsKey(startOfMonthKey(key), 1), -1)
}

/** Shifts by whole months, clamping to the last day of the target month. */
export function addMonthsKey(key: DayKey, months: number): DayKey {
  const d = new Date(toUtcMs(key))
  const day = d.getUTCDate()
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1))
  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)
  ).getUTCDate()
  target.setUTCDate(Math.min(day, lastDay))
  return fromUtcMs(target.getTime())
}

/** Every day from `from` to `to`, inclusive. Empty when `from > to`. */
export function eachDayKey(from: DayKey, to: DayKey): DayKey[] {
  const out: DayKey[] = []
  const end = toUtcMs(to)
  for (let ms = toUtcMs(from); ms <= end; ms += MS_PER_DAY) out.push(fromUtcMs(ms))
  return out
}

/** Day keys sort lexicographically in calendar order, so plain string comparison is exact. */
export function compareDayKey(a: DayKey, b: DayKey): number {
  return a < b ? -1 : a > b ? 1 : 0
}

export function minDayKey(a: DayKey, b: DayKey): DayKey {
  return a < b ? a : b
}

export function maxDayKey(a: DayKey, b: DayKey): DayKey {
  return a > b ? a : b
}
