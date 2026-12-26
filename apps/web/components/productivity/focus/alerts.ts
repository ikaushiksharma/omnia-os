/** Two soft notes. Made in code, so there is no sound file to load. */
export function playChime() {
  try {
    const audio = new AudioContext()
    for (const [index, frequency] of [660, 880].entries()) {
      const start = audio.currentTime + index * 0.22
      const note = audio.createOscillator()
      const volume = audio.createGain()
      note.frequency.value = frequency
      volume.gain.setValueAtTime(0.0001, start)
      volume.gain.exponentialRampToValueAtTime(0.25, start + 0.03)
      volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.6)
      note.connect(volume).connect(audio.destination)
      note.start(start)
      note.stop(start + 0.65)
    }
    setTimeout(() => void audio.close(), 1500)
  } catch {
    // No audio device, or the browser blocks sound until the page is clicked.
  }
}

/** Shows a system notification. Goes through the service worker, the only way phones allow. */
export async function notify(title: string, body: string) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return
  const options = { body, tag: 'focus-timer', data: { url: '/productivity/focus' } }
  try {
    const registration = await navigator.serviceWorker.register('/sw.js')
    await registration.showNotification(title, options)
  } catch {
    new Notification(title, options)
  }
}

/**
 * Calls back every second, also in a background tab. Browsers slow a hidden page's own timers to
 * once a minute, but not a worker's.
 */
export function everySecond(callback: () => void): () => void {
  const source = new Blob(['setInterval(() => postMessage(0), 1000)'], { type: 'text/javascript' })
  const url = URL.createObjectURL(source)
  const worker = new Worker(url)
  worker.onmessage = callback
  return () => {
    worker.terminate()
    URL.revokeObjectURL(url)
  }
}
