'use client'
import { useState } from 'react'
import { Bell, BellOff, X } from 'lucide-react'
import { notificationsApi } from '@repo/api-client'

export default function NotificationSettings() {
  const [isOpen, setIsOpen] = useState(false)
  const [reminderTime, setReminderTime] = useState('20:00')
  const [isSubscribed, setIsSubscribed] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const urlBase64ToUint8Array = (base64String: string) => {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
    const base64 = (base64String + padding).replace(/\-/g, '+').replace(/_/g, '/')
    const rawData = window.atob(base64)
    const outputArray = new Uint8Array(rawData.length)
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i)
    }
    return outputArray
  }

  const handleSubscribe = async () => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      alert('Push notifications are not supported by your browser.')
      return
    }

    setIsLoading(true)
    try {
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') {
        alert('Permission not granted for notifications')
        setIsLoading(false)
        return
      }

      const registration = await navigator.serviceWorker.register('/sw.js')
      const publicVapidKey =
        process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || 'YOUR_PUBLIC_VAPID_KEY_HERE'

      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicVapidKey)
      })

      const subJSON = subscription.toJSON()
      await notificationsApi.subscribe({
        endpoint: subJSON.endpoint as string,
        p256dh: subJSON.keys?.p256dh as string,
        auth: subJSON.keys?.auth as string,
        reminderTime
      })

      setIsSubscribed(true)
      setIsOpen(false)
    } catch (error) {
      console.error('Error subscribing to push notifications', error)
      alert('Failed to subscribe. Check console for details.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        title={isSubscribed ? 'Reminders enabled' : 'Set up reminders'}
        className={`p-2 rounded-xl glass-tier-2 border transition-all ${
          isSubscribed
            ? 'border-primary/40 text-primary'
            : 'border-border text-muted-foreground hover:text-foreground hover:border-primary/40'
        }`}
      >
        {isSubscribed ? <Bell size={17} /> : <BellOff size={17} />}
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
              </div>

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
                  {isLoading ? 'Enabling...' : isSubscribed ? 'Update' : 'Enable'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
