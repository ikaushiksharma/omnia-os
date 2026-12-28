'use client'

import { type DayKey, toDayKey } from '@repo/core'
import { useSyncExternalStore } from 'react'

function subscribe(onChange: () => void) {
  // A minute tick catches midnight; visibility catches a laptop waking up on a new day.
  const timer = setInterval(onChange, 60_000)
  document.addEventListener('visibilitychange', onChange)
  return () => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', onChange)
  }
}

/**
 * The browser's calendar date, re-rendering when it rolls over. `null` during server rendering
 * and hydration — the server's date may differ from the user's — so callers render a skeleton
 * until it is known.
 */
export function useToday(): DayKey | null {
  return useSyncExternalStore(
    subscribe,
    () => toDayKey(new Date()),
    () => null
  )
}

/** The current time to the minute, in milliseconds. `null` until the browser takes over. */
export function useMinute(): number | null {
  return useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / 60_000) * 60_000,
    () => null
  )
}
