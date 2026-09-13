'use client'

import { notificationsApi } from '@repo/api-client'
import { useCallback, useEffect, useState } from 'react'

export type PushState = 'loading' | 'unsupported' | 'denied' | 'off' | 'on'

const SW_URL = '/sw.js'

function urlBase64ToUint8Array(base64: string) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4)
  const raw = window.atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

function isSupported() {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  )
}

async function sendToServer(sub: PushSubscription) {
  const json = sub.toJSON()
  await notificationsApi.subscribe({
    endpoint: json.endpoint as string,
    p256dh: json.keys?.p256dh as string,
    auth: json.keys?.auth as string
  })
}

/**
 * This browser's push subscription. State is read from the browser *and* checked against the
 * server, which prunes subscriptions the push service reports as gone — if the two disagree,
 * the browser's subscription is re-registered rather than showing a misleading "on".
 */
export function usePushSubscription() {
  const [state, setState] = useState<PushState>('loading')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!isSupported()) return setState('unsupported')
    if (Notification.permission === 'denied') return setState('denied')
    const reg = await navigator.serviceWorker.getRegistration(SW_URL)
    const sub = await reg?.pushManager.getSubscription()
    if (!sub) return setState('off')
    try {
      const { subscribed } = await notificationsApi.status(sub.endpoint)
      if (!subscribed) await sendToServer(sub)
    } catch {
      // Offline or signed out — the browser subscription still exists, so report it as on.
    }
    setState('on')
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const enable = useCallback(async () => {
    if (!isSupported()) return
    setBusy(true)
    setError(null)
    try {
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') {
        setState(permission === 'denied' ? 'denied' : 'off')
        return
      }
      const { publicKey } = await notificationsApi.getVapidPublicKey()
      if (!publicKey) throw new Error('Push notifications are not configured on the server.')
      await navigator.serviceWorker.register(SW_URL)
      // register() resolves before the worker is active; subscribe() needs an active one.
      const registration = await navigator.serviceWorker.ready
      // A stale subscription left by a failed attempt makes subscribe() hang indefinitely.
      await (await registration.pushManager.getSubscription())?.unsubscribe()
      // subscribe() reaches the browser vendor's push service and can hang forever behind a
      // firewall or VPN; fail with a useful message instead.
      const sub = await Promise.race([
        registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey)
        }),
        new Promise<never>((_, reject) =>
          setTimeout(
            () =>
              reject(new Error('Timed out reaching the push service — check your network or VPN.')),
            15_000
          )
        )
      ])
      await sendToServer(sub)
      setState('on')
    } catch (err) {
      setError((err as Error).message || 'Could not turn on notifications.')
    } finally {
      setBusy(false)
    }
  }, [])

  const disable = useCallback(async () => {
    setBusy(true)
    setError(null)
    try {
      const reg = await navigator.serviceWorker.getRegistration(SW_URL)
      const sub = await reg?.pushManager.getSubscription()
      if (sub) {
        await notificationsApi.unsubscribe(sub.endpoint).catch(() => undefined)
        await sub.unsubscribe()
      }
      setState('off')
    } catch (err) {
      setError((err as Error).message || 'Could not turn off notifications.')
    } finally {
      setBusy(false)
    }
  }, [])

  return { state, busy, error, enable, disable, refresh }
}
