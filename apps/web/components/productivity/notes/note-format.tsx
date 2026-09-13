import { NOTE_HIGHLIGHT_END, NOTE_HIGHLIGHT_START } from '@repo/api-client'
import { Fragment } from 'react'

/** "14:05" today, "Yesterday", "Mon", "12 Aug", "12 Aug 2025". */
export function formatNoteDate(iso: string, now = new Date()): string {
  const d = new Date(iso)
  const sameDay = d.toDateString() === now.toDateString()
  if (sameDay) return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday'
  const days = (now.getTime() - d.getTime()) / 86_400_000
  if (days < 7) return d.toLocaleDateString(undefined, { weekday: 'short' })
  return d.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    ...(d.getFullYear() !== now.getFullYear() && { year: 'numeric' })
  })
}

export function formatFullDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

/**
 * Renders a search snippet, turning the server's highlight delimiters into <mark>s. The text
 * is split, never parsed as HTML, so note content can't inject markup.
 */
export function Snippet({ text }: { text: string }) {
  const parts = text.split(NOTE_HIGHLIGHT_START)
  return (
    <>
      {parts.map((part, i) => {
        // Snippet fragments are positional and never reorder.
        // biome-ignore lint/suspicious/noArrayIndexKey: see above
        if (i === 0) return <Fragment key={i}>{part}</Fragment>
        const [hit, rest] = part.split(NOTE_HIGHLIGHT_END)
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: positional fragments
          <Fragment key={i}>
            <mark className="rounded-sm bg-[color-mix(in_srgb,var(--viz-warning)_35%,transparent)] px-0.5 text-inherit">
              {hit}
            </mark>
            {rest}
          </Fragment>
        )
      })}
    </>
  )
}
