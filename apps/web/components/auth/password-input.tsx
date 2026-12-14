'use client'

import { IconSwap } from '@repo/ui/components/icon-swap'
import { Input } from '@repo/ui/components/input'
import { cn } from '@repo/ui/lib/utils'
import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'

/** Password field with a show/hide toggle inside the right edge. */
export function PasswordInput({
  className,
  ...props
}: Omit<React.ComponentProps<'input'>, 'type'>) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <Input type={visible ? 'text' : 'password'} className={cn('pr-10', className)} {...props} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        className="-translate-y-1/2 absolute top-1/2 right-1 flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <IconSwap
          active={visible}
          activeIcon={<EyeOff className="size-4" />}
          inactiveIcon={<Eye className="size-4" />}
        />
      </button>
    </div>
  )
}
