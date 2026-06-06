'use client'
import { useState } from 'react'
import { Bell } from 'lucide-react'
import { notificationsApi } from '@repo/api-client'

export default function NotificationSettings() {
  const [isOpen, setIsOpen] = useState(false)
  const [reminderTime, setReminderTime] = useState('20:00')
  const [isSubscribed, setIsSubscribed] = useState(false)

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

    try {
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') {
        alert('Permission not granted for notifications')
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
      alert('Successfully enabled smart reminders!')
    } catch (error) {
      console.error('Error subscribing to push notifications', error)
      alert('Failed to subscribe. Check console for details.')
    }
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center space-x-2 px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-slate-200 rounded-xl hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors"
      >
        <Bell size={18} />
        <span>Reminders</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl p-6 w-full max-w-md shadow-2xl border border-slate-100 dark:border-zinc-800 animate-in zoom-in-95">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
              Smart Reminders
            </h2>
            <p className="text-slate-500 mb-6">
              Get a nudge when you're about to lose your streak.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Daily Reminder Time
                </label>
                <input
                  type="time"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  onClick={() => setIsOpen(false)}
                  className="flex-1 py-3 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-slate-300 rounded-xl font-medium hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSubscribe}
                  className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-colors shadow-sm shadow-blue-600/20"
                >
                  {isSubscribed ? 'Update Settings' : 'Enable Push'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
