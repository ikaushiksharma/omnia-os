import type { PersistedClient, Persister } from '@tanstack/react-query-persist-client'
import { del, get, set } from 'idb-keyval'

/** Saving copies the whole cache, and one page load changes it dozens of times. */
const SAVE_EVERY_MS = 1000

/** Keeps the query cache in IndexedDB, so a reload starts with the last known data. */
export function createIDBPersister(key: IDBValidKey): Persister {
  let latest: PersistedClient | undefined
  let timer: ReturnType<typeof setTimeout> | undefined

  return {
    persistClient: (client) => {
      latest = client
      timer ??= setTimeout(() => {
        timer = undefined
        void set(key, latest).catch(() => {})
      }, SAVE_EVERY_MS)
    },
    restoreClient: () => get<PersistedClient>(key),
    removeClient: () => {
      clearTimeout(timer)
      timer = undefined
      return del(key).catch(() => {})
    }
  }
}
