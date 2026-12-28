'use client'

import { usePathname } from 'next/navigation'
import { type ReactNode, useLayoutEffect, useRef } from 'react'
import { canAnimate } from '@/lib/motion'

/**
 * Native scrolling keeps wheel, trackpad, keyboard and virtualized lists in sync.
 *
 * A new section settles in as it appears. The page is already rendered by then, so this never
 * holds it up, and it runs on the compositor while the page loads its data.
 */
export function ScrollPanel({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  // Opening one note after another stays put: only the section counts.
  const section = usePathname().split('/').slice(0, 3).join('/')
  const shown = useRef(section)

  useLayoutEffect(() => {
    if (shown.current === section) return
    shown.current = section
    if (!canAnimate()) return
    ref.current?.animate(
      [
        { opacity: 0, transform: 'translateY(8px)' },
        { opacity: 1, transform: 'none' }
      ],
      { duration: 220, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
    )
  }, [section])

  return (
    <div
      ref={ref}
      id="main-scroll"
      tabIndex={-1}
      className="ui-workspace-enter ui-enter-content min-h-0 flex-1 overflow-auto overscroll-contain outline-none"
    >
      {children}
    </div>
  )
}
