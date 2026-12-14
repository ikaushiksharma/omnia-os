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
      className={cn('flex flex-col gap-4 px-4 pt-7 pb-5 sm:px-6 lg:px-8 lg:pt-9', className)}
      {...props}
    >
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <h1 className="text-2xl font-semibold tracking-[-0.035em] text-foreground sm:text-3xl">
            {title}
          </h1>
          {description && (
            <p className="max-w-[65ch] text-sm text-muted-foreground">{description}</p>
          )}
        </div>
        {actions && <div className="flex min-w-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </header>
  )
}

/** Horizontal padding that matches PageHeader, for the body below it. */
const pageGutter = 'px-4 sm:px-6 lg:px-8'

export { PageHeader, pageGutter }
