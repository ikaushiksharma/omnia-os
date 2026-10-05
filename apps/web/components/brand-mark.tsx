import { cn } from '@repo/ui/lib/utils'

/**
 * Omnia's mark: one orbit, one body on it. Everything you track, held in a single loop.
 * A plain geometric mark, so it is drawn inline rather than shipped as an asset.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: decorative, always rendered beside the wordmark
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className={cn('size-6', className)}>
      <rect width="24" height="24" rx="7" className="fill-primary" />
      <circle cx="12" cy="12" r="5.75" className="stroke-primary-foreground" strokeWidth="2" />
      <circle cx="16.1" cy="7.9" r="2.1" className="fill-primary-foreground" />
    </svg>
  )
}
