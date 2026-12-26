'use client'
import { idbPersister, queryClient } from '@repo/api-client'
import { TooltipProvider } from '@repo/ui/components/tooltip'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { ThemeStoreProvider } from '@/lib/theme-store'
import { InteractionMode } from './providers/interaction-mode'

const ONE_DAY_MS = 1000 * 60 * 60 * 24

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister: idbPersister,
        maxAge: ONE_DAY_MS, // evict persisted cache older than 24 h
        buster: '2026-12-b' // change this when cached data changes shape, so old copies are dropped
      }}
    >
      <ThemeStoreProvider>
        <TooltipProvider>
          <InteractionMode />
          {children}
        </TooltipProvider>
      </ThemeStoreProvider>
    </PersistQueryClientProvider>
  )
}
