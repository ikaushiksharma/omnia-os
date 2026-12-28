'use client'

import { useThemeStore } from '@/lib/theme-store'
import Counter from './react-bits/counter'

/** A number whose digits roll when it changes. Plain text when motion is reduced. */
export function RollingNumber({ value, intro = false }: { value: number; intro?: boolean }) {
  const { config } = useThemeStore()
  if (config.reduceMotion) return <span className="tabular-nums">{value.toLocaleString()}</span>
  return (
    <Counter
      value={value}
      intro={intro}
      fontSize="inherit"
      duration={0.6}
      bounce={0.12}
      motionBlur={false}
      fade={0.15}
      padding={4}
    />
  )
}
