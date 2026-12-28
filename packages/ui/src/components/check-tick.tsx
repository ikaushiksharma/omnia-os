import type * as React from 'react'

/** A tick drawn left to right. Inside `.ui-check` it draws itself when the check turns on. */
export function CheckTick(props: React.ComponentProps<'svg'>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path className="ui-check-tick" pathLength={1} d="m4.5 12.5 5 5L19.5 7" />
    </svg>
  )
}
