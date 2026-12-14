import type { ReactNode } from 'react'

/** Native scrolling keeps wheel, trackpad, keyboard and virtualized lists in sync. */
export function ScrollPanel({ children }: { children: ReactNode }) {
  return (
    <div
      id="main-scroll"
      tabIndex={-1}
      className="ui-workspace-enter ui-enter-content min-h-0 flex-1 overflow-auto overscroll-contain outline-none"
    >
      {children}
    </div>
  )
}
