'use client'

import { createIDBPersister, createQueryClient, SESSION_ENDED } from '@repo/api-client'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { del } from 'idb-keyval'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { useSession } from '@/lib/auth-client'
import { FocusProvider, timerKey } from '../productivity/focus/focus-provider'

function workspace(userId: string) {
  const client = createQueryClient()
  const persister = createIDBPersister(`reactQuery:${userId}`)
  return {
    userId,
    client,
    persister,
    clear() {
      client.clear()
      void persister.removeClient()
      try {
        localStorage.removeItem(timerKey(userId))
      } catch {
        /* Browser storage unavailable. */
      }
    }
  }
}

/** Mount private queries only after Better Auth has identified the account. */
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { data, isPending, error } = useSession()
  const userId = error?.status === 401 ? undefined : data?.user.id
  const current = useMemo(() => (userId ? workspace(userId) : null), [userId])
  const previous = useRef(current)
  const [ended, setEnded] = useState<typeof current>(null)

  useEffect(() => {
    // Never restore the old, ownerless cache or timer.
    void del('reactQuery').catch(() => {})
    try {
      localStorage.removeItem('omnia:focus-timer')
    } catch {
      /* Browser storage unavailable. */
    }
  }, [])

  useEffect(() => {
    if (isPending || (error && error.status !== 401)) return
    if (previous.current !== current) previous.current?.clear()
    previous.current = current
    if (!current) {
      const here = window.location.pathname + window.location.search
      window.location.replace(`/auth/sign-in?callbackURL=${encodeURIComponent(here)}`)
      return
    }
    function endSession() {
      current?.clear()
      setEnded(current)
    }
    window.addEventListener(SESSION_ENDED, endSession)
    return () => window.removeEventListener(SESSION_ENDED, endSession)
  }, [current, isPending, error])

  if (error && error.status !== 401)
    return <p role="alert">Could not verify your session. Reload to try again.</p>
  if (isPending || !current || ended === current) return <p role="status">Loading workspace…</p>
  return (
    <PersistQueryClientProvider
      key={current.userId}
      client={current.client}
      persistOptions={{
        persister: current.persister,
        maxAge: 86400000,
        buster: '2026-12-b'
      }}
    >
      <FocusProvider userId={current.userId}>{children}</FocusProvider>
    </PersistQueryClientProvider>
  )
}
