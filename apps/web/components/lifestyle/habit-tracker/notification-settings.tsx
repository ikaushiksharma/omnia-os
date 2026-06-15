'use client'
import { notificationsApi } from '@repo/api-client'
import { Bell, BellOff, Loader2, X } from 'lucide-react'
import { useEffect, useState } from 'react'

const urlBase64ToUint8Array = (base64String: string) => {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

export default function NotificationSettings() {
  const [isOpen, setIsOpen] = useState(false)
  const [reminderTime, setReminderTime] = useState('20:00')
  const [isSubscribed, setIsSubscribed] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Hydrate subscription state from existing SW registration on mount
  useEffect(() => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return

    navigator.serviceWorker.getRegistration('/sw.js').then(async (reg) => {
      if (!reg) return
      const sub = await reg.pushManager.getSubscription()
      if (sub) setIsSubscribed(true)
    })
  }, [])

  const handleSubscribe = async () => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      setError('Push notifications not supported by your browser.')
      return
    }

    setIsLoading(true)
    setError(null)
    try {
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') {
        setError('Notification permission denied.')
        return
      }

      // Fetch VAPID public key from API (no env var dependency)
      const { publicKey } = await notificationsApi.getVapidPublicKey()
      if (!publicKey) {
        setError('Push notifications are not configured on this server.')
        return
      }

      await navigator.serviceWorker.register('/sw.js')
      // Wait for SW to become active — register() resolves on registration,
      // not activation. pushManager.subscribe() requires an active SW.
      const registration = await navigator.serviceWorker.ready

      // Clear any stale existing subscription — a leftover sub from a prior
      // failed attempt will cause pushManager.subscribe() to hang indefinitely.
      const existingSub = await registration.pushManager.getSubscription()
      if (existingSub) await existingSub.unsubscribe()

      // pushManager.subscribe() makes a network call to Chrome's push service
      // (FCM). If blocked by a firewall/VPN/network issue it hangs forever with
      // no error. Timeout gives a useful error instead.
      const subscription = await Promise.race([
        registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey)
        }),
        new Promise<never>((_, reject) =>
          setTimeout(
            () =>
              reject(
                new Error(
                  'Subscription timed out. Browser may be unable to reach push service — check network/VPN.'
                )
              ),
            15000
          )
        )
      ])

      const subJSON = subscription.toJSON()
      await notificationsApi.subscribe({
        endpoint: subJSON.endpoint as string,
        p256dh: subJSON.keys?.p256dh as string,
        auth: subJSON.keys?.auth as string,
        reminderTime
      })

      setIsSubscribed(true)
      setIsOpen(false)
    } catch (err) {
      console.error('Error subscribing to push notifications', err)
      setError('Failed to enable notifications. Check console for details.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleUnsubscribe = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const reg = await navigator.serviceWorker.getRegistration('/sw.js')
      const sub = await reg?.pushManager.getSubscription()
      if (sub) {
        await notificationsApi.unsubscribe(sub.endpoint)
        await sub.unsubscribe()
      }
      setIsSubscribed(false)
    } catch (err) {
      console.error('Error unsubscribing from push notifications', err)
      setError('Failed to unsubscribe.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      <button
        onClick={() => (isSubscribed ? handleUnsubscribe() : setIsOpen(true))}
        title={isSubscribed ? 'Disable reminders' : 'Set up reminders'}
        disabled={isLoading}
        className={`p-2 rounded-xl glass-tier-2 border transition-all disabled:opacity-50 ${
          isSubscribed
            ? 'border-primary/40 text-primary'
            : 'border-border text-muted-foreground hover:text-foreground hover:border-primary/40'
        }`}
      >
        {isLoading ? (
          <Loader2 size={17} className="animate-spin" />
        ) : isSubscribed ? (
          <Bell size={17} />
        ) : (
          <BellOff size={17} />
        )}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in-0 duration-200">
          <div className="glass-tier-3 border border-glass-border w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <div className="flex items-center gap-2">
                <Bell size={15} className="text-primary" />
                <h2 className="text-sm font-semibold text-foreground">Smart Reminders</h2>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
              >
                <X size={14} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-xs text-muted-foreground">
                Get a nudge when you&apos;re about to break your streak. We&apos;ll only notify you
                if you still have habits left for the day.
              </p>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Daily Reminder Time
                </label>
                <input
                  type="time"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  className="w-full px-3 py-2.5 bg-input/50 border border-border rounded-lg text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                />
                <p className="text-[11px] text-muted-foreground">
                  Reminders fire on the hour — e.g. 20:30 becomes 20:00.
                </p>
              </div>

              {error && (
                <p className="text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => setIsOpen(false)}
                  className="flex-1 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted rounded-xl border border-border transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubscribe}
                  disabled={isLoading}
                  className="flex-1 py-2.5 bg-primary text-primary-foreground text-sm font-medium rounded-xl hover:opacity-90 transition-all disabled:opacity-50 shadow-sm shadow-primary/20"
                >
                  {isLoading ? 'Enabling...' : 'Enable'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
