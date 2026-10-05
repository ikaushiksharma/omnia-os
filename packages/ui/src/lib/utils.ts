import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * The surface used by every floating layer (dropdowns, popovers, dialogs, selects). Solid
 * `--popover`; in ambient mode it is 94% opaque, so the light blur keeps it legible over
 * busy content.
 */
export const floatingSurface =
  'bg-popover text-popover-foreground border shadow-lg [[data-ambient=on]_&]:backdrop-blur-xl'
