'use client'

import { useTheme } from 'next-themes'
import { Toaster } from 'sonner'

/** Sonner follows the resolved colour mode and uses the app's surface tokens. */
export function AppToaster() {
  const { resolvedTheme } = useTheme()
  return (
    <Toaster
      theme={resolvedTheme === 'dark' ? 'dark' : 'light'}
      position="bottom-right"
      richColors
      closeButton
      toastOptions={{
        style: {
          fontFamily: 'var(--font-sans)',
          borderRadius: 'calc(var(--radius) + 2px)'
        }
      }}
    />
  )
}
