import { dayKeyToLocalDate } from '@repo/core'

/** A name needs about this many week columns, or it runs into the next one. */
const LABEL_WEEKS = 3

/** Month names for a grid of week columns: where each month starts, when its name fits. */
export function monthLabels(weeks: ({ date: string } | null)[][]) {
  const starts: { week: number; label: string }[] = []
  let month = -1
  weeks.forEach((days, week) => {
    const first = days.find((day) => day !== null)
    if (!first) return
    const date = dayKeyToLocalDate(first.date)
    if (date.getMonth() === month) return
    month = date.getMonth()
    starts.push({ week, label: date.toLocaleDateString(undefined, { month: 'short' }) })
  })
  return starts.filter(({ week }, i) => (starts[i + 1]?.week ?? weeks.length) - week >= LABEL_WEEKS)
}

/** Ref for a scrolling heatmap: opens at the newest weeks instead of the oldest. */
export function scrollToNewest(element: HTMLElement | null) {
  if (element) element.scrollLeft = element.scrollWidth
}
