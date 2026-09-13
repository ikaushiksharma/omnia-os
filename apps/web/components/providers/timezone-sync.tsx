'use client'

import { userApi } from '@repo/api-client'
import { useEffect } from 'react'

const STORAGE_KEY = 'omnia:synced-timezone'

/**
 * Keeps `User.timezone` in step with the browser, so server-side "today" (reminders, digests,
 * briefings) matches the user's wall clock. One PATCH per browser session, and only when the
 * zone actually changed — after travel, say.
 */
export function TimezoneSync() {
  useEffect(() => {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (!timezone) return
    try {
      if (sessionStorage.getItem(STORAGE_KEY) === timezone) return
    } catch {
      // storage unavailable (private mode) — fall through and sync anyway
    }
    userApi
      .updateProfile({ timezone })
      .then(() => {
        try {
          sessionStorage.setItem(STORAGE_KEY, timezone)
        } catch {}
      })
      .catch(() => {
        // Non-critical: the server falls back to the last stored zone (or UTC).
      })
  }, [])
  return null
}
