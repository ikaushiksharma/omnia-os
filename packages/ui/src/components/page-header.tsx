import { cn } from '@repo/ui/lib/utils'
import type * as React from 'react'

/**
 * The one page header. Every top-level page starts with this so titles, spacing and the
 * action slot line up across the app.
 *
 *   <PageHeader title="Projects" description="Boards for longer-running work" actions={<Button/>} />
 */
function PageHeader({
  title,
  description,
  actions,
  children,
  className,
  ...props
}: Omit<React.ComponentProps<'header'>, 'title'> & {
  title: React.ReactNode
  description?: React.ReactNode
  actions?: React.ReactNode
}) {
  return (
    <header
      data-slot="page-header"
      className={cn('flex flex-col gap-4 px-4 pt-6 pb-4 sm:px-6 lg:px-8', className)}
      {...props}
    >
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 space-y-1">
          <h1 className="truncate text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {title}
          </h1>
          {description && (
            <p className="max-w-[65ch] text-sm text-muted-foreground">{description}</p>
          )}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </header>
  )
}

/** Horizontal padding that matches PageHeader, for the body below it. */
const pageGutter = 'px-4 sm:px-6 lg:px-8'

export { PageHeader, pageGutter }
