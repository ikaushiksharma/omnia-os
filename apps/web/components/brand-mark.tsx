import { cn } from '@repo/ui/lib/utils'

/**
 * Omnia's mark: an O with one body on its orbit. The body sits in its own notch, and the ring
 * thickens away from it like a waxing moon. Drawn inline so it follows the theme; the same shape
 * is in `app/icon.svg`, `app/favicon.ico` and `app/apple-icon.png`.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn('size-6', className)}>
      <rect width="32" height="32" rx="9" className="fill-primary" />
      <g className="brand-orbit fill-primary-foreground">
        <path d="M26.59 13.03A11 11 0 1 1 18.97 5.41A5.5 5.5 0 0 0 16.73 8.45A6.5 6.5 0 1 0 23.55 15.27A5.5 5.5 0 0 0 26.59 13.03Z" />
        <circle cx="22.01" cy="9.99" r="3.4" />
      </g>
    </svg>
  )
}
