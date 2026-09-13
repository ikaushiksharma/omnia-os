import { QueryClient } from '@tanstack/react-query'
import { createIDBPersister } from './persister'

const ONE_DAY_MS = 1000 * 60 * 60 * 24

export const idbPersister = createIDBPersister()

// Singleton QueryClient — shared across the app
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60, // 1 minute — data stays "fresh" for 1 min
      gcTime: ONE_DAY_MS, // keep in memory (and persist) for 24 h
      retry: 3
    }
  }
})
