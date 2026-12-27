import { QueryClient } from '@tanstack/react-query'

export { createIDBPersister } from './persister'

const ONE_DAY_MS = 1000 * 60 * 60 * 24

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60, // 1 minute — data stays "fresh" for 1 min
        gcTime: ONE_DAY_MS, // keep in memory (and persist) for 24 h
        retry: 3
      }
    }
  })
}
