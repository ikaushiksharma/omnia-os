'use client'
import { TooltipProvider } from '@repo/ui/components/tooltip'
import { ThemeStoreProvider } from '@/lib/theme-store'
import { InteractionMode } from './providers/interaction-mode'

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeStoreProvider>
      <TooltipProvider>
        <InteractionMode />
        {children}
      </TooltipProvider>
    </ThemeStoreProvider>
  )
}
