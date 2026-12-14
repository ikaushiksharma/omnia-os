import { cn } from '@repo/ui/lib/utils'
import type { ReactNode } from 'react'

/** Both layers stay mounted, so a reversed state change retargets its transition. */
export function IconSwap({
  active,
  activeIcon,
  inactiveIcon,
  className
}: {
  active: boolean
  activeIcon: ReactNode
  inactiveIcon: ReactNode
  className?: string
}) {
  return (
    <span aria-hidden="true" data-slot="icon-swap" className={cn('ui-icon-swap', className)}>
      <span data-active={!active}>{inactiveIcon}</span>
      <span data-active={active}>{activeIcon}</span>
    </span>
  )
}
