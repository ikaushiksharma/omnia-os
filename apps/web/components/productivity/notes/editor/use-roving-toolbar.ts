import { type KeyboardEvent, useCallback } from 'react'

/**
 * Arrow-key navigation for a toolbar (WAI-ARIA pattern): the toolbar is one tab stop, ←/→ move
 * between its controls, Home/End jump to the ends.
 */
export function useRovingToolbar() {
  return useCallback((e: KeyboardEvent<HTMLElement>) => {
    const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End']
    if (!keys.includes(e.key)) return
    const items = [
      ...e.currentTarget.querySelectorAll<HTMLElement>('[data-toolbar-item]:not([disabled])')
    ]
    const i = items.indexOf(document.activeElement as HTMLElement)
    if (i === -1) return
    e.preventDefault()
    const next =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? items.length - 1
          : (i + (e.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length
    for (const el of items) el.tabIndex = -1
    items[next]!.tabIndex = 0
    items[next]!.focus()
  }, [])
}
