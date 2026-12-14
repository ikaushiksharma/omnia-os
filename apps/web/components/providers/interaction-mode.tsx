'use client'

import { useEffect } from 'react'

/** Keep frequent keyboard actions immediate, including layers rendered in portals. */
export function InteractionMode() {
  useEffect(() => {
    const root = document.documentElement
    const keyboard = () => {
      if (root.dataset.inputMethod !== 'keyboard') root.dataset.inputMethod = 'keyboard'
    }
    const pointer = () => {
      if (root.dataset.inputMethod !== 'pointer') root.dataset.inputMethod = 'pointer'
    }
    keyboard()
    document.addEventListener('keydown', keyboard, true)
    document.addEventListener('pointerdown', pointer, true)
    return () => {
      document.removeEventListener('keydown', keyboard, true)
      document.removeEventListener('pointerdown', pointer, true)
      delete root.dataset.inputMethod
    }
  }, [])
  return null
}
