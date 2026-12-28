import { cn } from '@repo/ui/lib/utils'

function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="skeleton"
      className={cn('ui-shimmer rounded-md bg-muted', className)}
      {...props}
    />
  )
}

export { Skeleton }
