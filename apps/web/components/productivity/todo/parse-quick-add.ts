import type { Task } from '@repo/api-client'
import { addDaysKey, type DayKey, isDayKey, weekdayOf } from '@repo/core'

export interface QuickAdd {
  title: string
  dueDate?: DayKey
  dueTime?: string
  priority?: Task['priority']
  labels: string[]
}

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

function parseDate(text: string, today: DayKey): DayKey | undefined {
  if (text === 'today') return today
  if (/^(tomorrow|tmrw|tmr)$/.test(text)) return addDaysKey(today, 1)
  if (text === 'next week') return addDaysKey(today, 7)

  const ahead = /^in (\d{1,3}) (day|week)s?$/.exec(text)
  if (ahead) return addDaysKey(today, Number(ahead[1]) * (ahead[2] === 'week' ? 7 : 1))

  // Bare "sat", "sun" and "wed" are ordinary words too often, so they need "on" or "next".
  const day = /^(on |next |this )?([a-z]{3,9})$/.exec(text)
  if (day?.[2]) {
    const name = day[2]
    const index = WEEKDAYS.findIndex((w) => w === name || w.slice(0, 3) === name)
    if (index >= 0 && (day[1] || !['sat', 'sun', 'wed'].includes(name))) {
      return addDaysKey(today, (index - weekdayOf(today) + 7) % 7 || 7)
    }
  }

  const date = /^(?:on )?(?:(\d{1,2}) ([a-z]{3,9})|([a-z]{3,9}) (\d{1,2}))$/.exec(text)
  if (date) {
    const month = MONTHS.indexOf((date[2] ?? date[3] ?? '').slice(0, 3)) + 1
    const monthDay = `${String(month).padStart(2, '0')}-${(date[1] ?? date[4] ?? '').padStart(2, '0')}`
    const year = Number(today.slice(0, 4))
    const thisYear = `${year}-${monthDay}`
    const key = thisYear < today ? `${year + 1}-${monthDay}` : thisYear
    if (month > 0 && isDayKey(key)) return key
  }
  return undefined
}

function parseTime(text: string): string | undefined {
  const m = /^(?:at )?(\d{1,2})(?::([0-5]\d))? ?(am|pm)?$/.exec(text)
  // A lone number is far more often a quantity than an hour.
  if (!m || (!m[2] && !m[3])) return undefined
  let hour = Number(m[1])
  if (m[3]) {
    if (hour < 1 || hour > 12) return undefined
    hour = (hour % 12) + (m[3] === 'pm' ? 12 : 0)
  }
  if (hour > 23) return undefined
  return `${String(hour).padStart(2, '0')}:${m[2] ?? '00'}`
}

function parsePriority(text: string): Task['priority'] | undefined {
  const m = /^!?(urgent|high|medium|low)( priority)?$/.exec(text)
  return m?.[1] as Task['priority'] | undefined
}

/**
 * Reads details off the end of what was typed: "Pay rent tomorrow 6pm high #home". Only the end
 * is read, so words like "today" or "high" inside a title are left alone.
 */
export function parseQuickAdd(input: string, today: DayKey): QuickAdd {
  const words = input.trim().split(/\s+/)
  const found: QuickAdd = { title: '', labels: [] }

  function takeTail(): boolean {
    for (const size of [3, 2, 1]) {
      if (words.length <= size) continue
      const tail = words.slice(-size).join(' ')
      const text = tail.toLowerCase()
      const label = size === 1 ? /^#([\p{L}\p{N}_-]+)$/u.exec(tail)?.[1] : undefined
      const dueDate = found.dueDate ? undefined : parseDate(text, today)
      const dueTime = found.dueTime ? undefined : parseTime(text)
      const priority = found.priority ? undefined : parsePriority(text)

      if (label) found.labels.unshift(label)
      else if (dueDate) found.dueDate = dueDate
      else if (dueTime) found.dueTime = dueTime
      else if (priority) found.priority = priority
      else continue

      words.splice(-size)
      return true
    }
    return false
  }
  while (takeTail());

  found.title = words.join(' ')
  if (found.dueTime && !found.dueDate) found.dueDate = today
  return found
}
