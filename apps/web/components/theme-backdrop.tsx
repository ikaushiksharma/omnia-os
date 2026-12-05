'use client'

import { useEffect, useState } from 'react'
import DarkVeil from './DarkVeil'

interface VeilTheme {
  color: string
  dark: boolean
  reducedMotion: boolean
}

export function ThemeBackdrop() {
  const [theme, setTheme] = useState<VeilTheme | null>(null)

  useEffect(() => {
    const root = document.documentElement
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')

    function syncTheme() {
      if (root.dataset.ambient !== 'on') {
        setTheme(null)
        return
      }

      const color = getComputedStyle(root).getPropertyValue('--primary').trim() || '#c3b5dc'
      const dark = root.classList.contains('dark')
      const reducedMotion = motion.matches || root.hasAttribute('data-reduce-motion')

      setTheme((previous) =>
        previous?.color === color &&
        previous.dark === dark &&
        previous.reducedMotion === reducedMotion
          ? previous
          : { color, dark, reducedMotion }
      )
    }

    const observer = new MutationObserver(syncTheme)
    observer.observe(root, {
      attributeFilter: ['class', 'data-theme', 'data-ambient', 'data-reduce-motion']
    })
    motion.addEventListener('change', syncTheme)
    syncTheme()

    return () => {
      observer.disconnect()
      motion.removeEventListener('change', syncTheme)
    }
  }, [])

  return (
    <div
      aria-hidden
      className="ambient-backdrop pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-white dark:bg-black"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 42% 40% at bottom right, color-mix(in srgb, var(--secondary) 15%, transparent), transparent)'
      }}
    >
      {theme && (
        <DarkVeil
          color={theme.color}
          lightMode={!theme.dark}
          opacity={theme.dark ? 0.7 : 0.33}
          dpr={1}
          paused={theme.reducedMotion}
          intro={!theme.reducedMotion}
          mouseInteraction={!theme.reducedMotion}
          aria-hidden
        />
      )}
    </div>
  )
}
