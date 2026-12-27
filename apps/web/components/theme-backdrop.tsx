'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'

// Off by default, so its code is only fetched when the ambient backdrop is on.
const DarkVeil = dynamic(() => import('./DarkVeil'), { ssr: false })

interface VeilTheme {
  color: string
  dark: boolean
}

export function ThemeBackdrop() {
  const [theme, setTheme] = useState<VeilTheme | null>(null)

  useEffect(() => {
    const root = document.documentElement

    function syncTheme() {
      if (root.dataset.ambient !== 'on') {
        setTheme(null)
        return
      }

      const color = getComputedStyle(root).getPropertyValue('--primary').trim() || '#c3b5dc'
      const dark = root.classList.contains('dark')

      setTheme((previous) =>
        previous?.color === color && previous.dark === dark ? previous : { color, dark }
      )
    }

    const observer = new MutationObserver(syncTheme)
    observer.observe(root, {
      attributeFilter: ['class', 'data-theme', 'data-ambient']
    })
    syncTheme()

    return () => observer.disconnect()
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
          // One still picture. Redrawn every frame behind the page, it slowed all scrolling.
          paused
          intro={false}
          mouseInteraction={false}
          aria-hidden
        />
      )}
    </div>
  )
}
