'use client'

import { useAccent } from '@/lib/hooks/use-accent'
import { useThemeStore } from '@/lib/theme-store'
import SoftAurora from './react-bits/soft-aurora'

/**
 * Slow light in the theme's colors, for the few full-window moments: signing in and full
 * screen focus. It stops drawing when hidden, and holds still when motion is reduced.
 */
export default function AccentAurora({ dark = false }: { dark?: boolean }) {
  const accent = useAccent()
  const { reduceMotion } = useThemeStore().config
  if (!accent) return null
  return (
    <SoftAurora
      color1={accent.primary}
      color2={accent.secondary}
      lightMode={!dark && !accent.dark}
      spectrum={0.15}
      speed={reduceMotion ? 0 : 0.35}
      intro={!reduceMotion}
      scale={1.2}
      bandHeight={0.42}
      bandSpread={1.1}
      layerOffset={3}
      brightness={1.15}
      mouseInfluence={0.08}
      clickPulse={false}
    />
  )
}
