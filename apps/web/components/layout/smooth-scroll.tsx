'use client'

import Lenis from 'lenis'
import { type ReactNode, type RefObject, useEffect, useRef } from 'react'

function useSmoothScroll(panelRef?: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const panel = panelRef?.current
    if (panelRef && !panel) return

    const lenis = new Lenis({
      wrapper: panel ?? window,
      content: panel ?? document.documentElement,
      // Read the panel's scroll height directly as virtualized content changes.
      naiveDimensions: Boolean(panel),
      autoRaf: true,
      lerp: 0.085,
      allowNestedScroll: true,
      respectReducedMotion: true,
      stopInertiaOnNavigate: true
    })

    return () => lenis.destroy()
  }, [panelRef])
}

export function PageSmoothScroll() {
  useSmoothScroll()
  return null
}

export function SmoothScrollPanel({ children }: { children: ReactNode }) {
  const panelRef = useRef<HTMLDivElement>(null)
  useSmoothScroll(panelRef)

  // The window instance skips this panel. The panel instance owns its wheel events.
  return (
    <div
      ref={panelRef}
      id="main-scroll"
      data-lenis-prevent
      className="min-h-0 flex-1 overflow-auto"
    >
      {children}
    </div>
  )
}
