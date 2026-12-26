import { useCallback, useSyncExternalStore } from 'react'

const listeners = new Set<() => void>()
/** Parsed values by key, so an unchanged entry keeps the same object between renders. */
const cache = new Map<string, { raw: string; value: unknown }>()

export function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return fallback
    const hit = cache.get(key)
    if (hit?.raw === raw) return hit.value as T
    const value = JSON.parse(raw) as T
    cache.set(key, { raw, value })
    return value
  } catch {
    return fallback
  }
}

function subscribe(onChange: () => void) {
  listeners.add(onChange)
  window.addEventListener('storage', onChange)
  return () => {
    listeners.delete(onChange)
    window.removeEventListener('storage', onChange)
  }
}

/** State kept in this browser and shared by its tabs. `fallback` must be a constant. */
export function useStored<T>(key: string, fallback: T): [T, (value: T) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => readStored(key, fallback),
    () => fallback
  )
  const setValue = useCallback(
    (next: T) => {
      try {
        localStorage.setItem(key, JSON.stringify(next))
      } catch {
        // Storage is blocked or full, so the change can't be kept.
      }
      for (const notify of listeners) notify()
    },
    [key]
  )
  return [value, setValue]
}
