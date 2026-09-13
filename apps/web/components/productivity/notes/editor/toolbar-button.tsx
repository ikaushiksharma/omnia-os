'use client'

import { Button } from '@repo/ui/components/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@repo/ui/components/tooltip'
import { cn } from '@repo/ui/lib/utils'
import { forwardRef } from 'react'

/** An icon button with an accessible name, pressed state and a tooltip showing its shortcut. */
export const ToolbarButton = forwardRef<
  HTMLButtonElement,
  React.ComponentProps<typeof Button> & {
    label: string
    shortcut?: string
    active?: boolean
    first?: boolean
  }
>(function ToolbarButton({ label, shortcut, active, first, className, children, ...props }, ref) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          ref={ref}
          type="button"
          variant="ghost"
          size="icon"
          data-toolbar-item=""
          tabIndex={first ? 0 : -1}
          aria-label={label}
          aria-pressed={active === undefined ? undefined : active}
          className={cn(
            'size-9 shrink-0 sm:size-8',
            active && 'bg-primary/15 text-primary',
            className
          )}
          onMouseDown={(e) => e.preventDefault()}
          {...props}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">
        {label}
        {shortcut && <span className="ml-2 opacity-60">{shortcut}</span>}
      </TooltipContent>
    </Tooltip>
  )
})
