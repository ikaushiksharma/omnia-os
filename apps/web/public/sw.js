/* Omnia OS service worker — web push for habit reminders and briefings. */

const DEFAULT_URL = '/lifestyle/habit-tracker'
const ICON = '/apple-icon.png'

self.addEventListener('push', (event) => {
  if (!event.data) return
  let data
  try {
    data = event.data.json()
  } catch {
    data = { title: 'Omnia OS', body: event.data.text() }
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'Omnia OS', {
      body: data.body || '',
      icon: ICON,
      badge: ICON,
      tag: data.tag,
      renotify: Boolean(data.tag),
      vibrate: [100, 50, 100],
      actions: Array.isArray(data.actions) ? data.actions.slice(0, 2) : [],
      data: data.data || {}
    })
  )
})

async function focusOrOpen(url) {
  const target = new URL(url || DEFAULT_URL, self.location.origin).href
  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
  for (const client of windows) {
    if (client.url === target && 'focus' in client) return client.focus()
  }
  const sameOrigin = windows.find((c) => new URL(c.url).origin === self.location.origin)
  if (sameOrigin && 'navigate' in sameOrigin) {
    await sameOrigin.navigate(target)
    return sameOrigin.focus()
  }
  return self.clients.openWindow(target)
}

/** "Mark done" logs the habit without opening the app; the session cookie authenticates it. */
async function markDone(data) {
  const res = await fetch(`/api/lifestyle/habits/${data.habitId}/logs/${data.date}?today=${data.date}`, {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'completed' })
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  await self.registration.showNotification('Marked done ✓', {
    body: 'Nice work — your streak is safe.',
    icon: ICON,
    tag: `done-${data.habitId}-${data.date}`
  })
}

self.addEventListener('notificationclick', (event) => {
  const data = event.notification.data || {}
  event.notification.close()
  if (event.action === 'done' && data.habitId && data.date) {
    // If the quick action fails (signed out, offline), fall back to opening the app.
    event.waitUntil(markDone(data).catch(() => focusOrOpen(data.url)))
    return
  }
  event.waitUntil(focusOrOpen(data.url))
})

/** Browsers rotate push endpoints; re-register so reminders keep arriving. */
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    (async () => {
      const res = await fetch('/api/communications/notifications/vapid-public-key', { credentials: 'include' })
      const { data } = await res.json()
      const key = data && data.publicKey
      if (!key) return
      const padding = '='.repeat((4 - (key.length % 4)) % 4)
      const raw = atob((key + padding).replace(/-/g, '+').replace(/_/g, '/'))
      const sub = await self.registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: Uint8Array.from(raw, (c) => c.charCodeAt(0))
      })
      const json = sub.toJSON()
      await fetch('/api/communications/notifications/subscribe', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint: json.endpoint, p256dh: json.keys.p256dh, auth: json.keys.auth })
      })
    })()
  )
})
