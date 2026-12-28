import { cn } from '@repo/ui/lib/utils'

/** The single panel every auth page sits in. */
export function AuthCard({
  title,
  description,
  children,
  className
}: {
  title: string
  description?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('space-y-6 rounded-2xl border bg-card p-6 shadow-card sm:p-8', className)}>
      <div className="space-y-1 text-center">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </div>
  )
}

export function AuthDivider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 text-xs text-muted-foreground">
      <span className="h-px flex-1 bg-border" />
      {label}
      <span className="h-px flex-1 bg-border" />
    </div>
  )
}

/** Only same-origin relative paths are allowed, so a crafted link can't bounce users off-site. */
export function safeCallbackPath(raw: string | null): string {
  if (!raw?.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) return '/'
  return raw
}
