'use client'

import dynamic from 'next/dynamic'
import { useAccent } from '@/lib/hooks/use-accent'
import { useThemeStore } from '@/lib/theme-store'

// Off by default, so its code is only fetched when the ambient backdrop is on.
const DarkVeil = dynamic(() => import('./DarkVeil'), { ssr: false })

function Veil() {
  const accent = useAccent()
  if (!accent) return null
  return (
    <DarkVeil
      color={accent.primary}
      lightMode={!accent.dark}
      opacity={accent.dark ? 0.7 : 0.33}
      dpr={1}
      // One still picture. Redrawn every frame behind the page, it slowed all scrolling.
      paused
      intro={false}
      mouseInteraction={false}
      aria-hidden
    />
  )
}

export function ThemeBackdrop() {
  const { ambient } = useThemeStore().config
  return (
    <div
      aria-hidden
      className="ambient-backdrop pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-white dark:bg-black"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 42% 40% at bottom right, color-mix(in srgb, var(--secondary) 15%, transparent), transparent)'
      }}
    >
      {ambient && <Veil />}
    </div>
  )
}
