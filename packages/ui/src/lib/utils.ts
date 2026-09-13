import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * The frosted surface used by every floating layer (dropdowns, popovers, dialogs, selects).
 * `--popover` is translucent in every theme, so the gradient darkens it enough to stay legible
 * over busy content and the blur does the rest.
 */
export const floatingSurface =
  'bg-popover bg-[linear-gradient(rgba(0,0,0,0.06),rgba(0,0,0,0.06))] dark:bg-[linear-gradient(rgba(0,0,0,0.45),rgba(0,0,0,0.45))] backdrop-blur-md text-popover-foreground border shadow-lg'
