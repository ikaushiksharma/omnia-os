import autoAnimate from '@formkit/auto-animate'
import { useCallback } from 'react'
import { useThemeStore } from '@/lib/theme-store'

const TIMING = { duration: 220, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
/** Past this many rows, watching and sliding them all costs more than it explains. */
const MAX_ROWS = 30

/**
 * Rows fade in and out of a list and the ones around them slide to their new place, so nothing
 * jumps when a row is added, finished or moved. Put the ref on the element that holds the rows.
 * Not for lists that dnd-kit sorts: it moves those rows itself. Pass `paused` while someone
 * types into a filter.
 */
export function useListMotion<T extends HTMLElement>(rows: number, paused = false) {
  const { reduceMotion } = useThemeStore().config
  const on = !reduceMotion && !paused && rows <= MAX_ROWS
  return useCallback(
    (list: T | null) => {
      // Attached only when it will be used: it sets up observers for every row.
      if (!list || !on) return
      const motion = autoAnimate(list, TIMING)
      return () => {
        motion.disable()
        motion.destroy?.()
      }
    },
    [on]
  )
}
