'use client'

import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react'
import {
  defaultConfig,
  MAX_REFRACTION,
  MIN_REFRACTION,
  normalize,
  STORAGE_KEY,
  type ThemeConfig
} from './theme-presets'

export {
  refractionLevels,
  THEME_INIT_SCRIPT,
  type ThemeConfig,
  type ThemePreset,
  type ThemeSwatch,
  themePresets
} from './theme-presets'

interface ThemeStore {
  config: ThemeConfig
  setPreset: (presetId: string) => void
  setAmbient: (ambient: boolean) => void
  setReduceMotion: (reduceMotion: boolean) => void
  setRefractionIntensity: (value: number) => void
  reset: () => void
}

const ThemeStoreContext = createContext<ThemeStore | null>(null)

function applyThemeToDOM(config: ThemeConfig) {
  const root = document.documentElement
  const changingPalette = root.dataset.theme !== config.presetId
  const transitionGuard = changingPalette ? document.createElement('style') : null
  if (transitionGuard) {
    // Like next-themes' color-mode guard, this commits the accent change in one paint.
    transitionGuard.textContent = '*,*::before,*::after{transition:none!important}'
    document.head.append(transitionGuard)
  }
  // Clear any legacy inline styles that were previously set by the store
  root.style.removeProperty('--primary')
  root.style.removeProperty('--secondary')
  root.style.removeProperty('--ring')
  root.style.removeProperty('--gradient-from')
  root.style.removeProperty('--gradient-via')
  root.style.removeProperty('--gradient-to')

  // Apply preset as data attribute so predefined CSS variables from themes.css can kick in
  root.setAttribute('data-theme', config.presetId)
  if (config.ambient) root.setAttribute('data-ambient', 'on')
  else root.removeAttribute('data-ambient')
  root.toggleAttribute('data-reduce-motion', config.reduceMotion)
  // Apply refraction intensity
  root.style.setProperty('--refraction-intensity', config.refractionIntensity.toString())
  if (transitionGuard) {
    void getComputedStyle(root).opacity
    requestAnimationFrame(() => requestAnimationFrame(() => transitionGuard.remove()))
  }
}

function parseStored(raw: string): ThemeConfig | null {
  try {
    return normalize(JSON.parse(raw))
  } catch {
    return null
  }
}

function readStored(): ThemeConfig | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? parseStored(raw) : null
  } catch {
    return null
  }
}

export function ThemeStoreProvider({ children }: { children: ReactNode }) {
  // Matches THEME_INIT_SCRIPT's result, so the first client render agrees with
  // what is already on <html>.
  const [config, setConfig] = useState<ThemeConfig>(defaultConfig)
  const [mounted, setMounted] = useState(false)

  // Load from localStorage on mount, and follow changes made in other tabs.
  useEffect(() => {
    const stored = readStored()
    if (stored) setConfig(stored)
    setMounted(true)

    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return
      const next = event.newValue ? parseStored(event.newValue) : defaultConfig
      if (next) setConfig(next)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // Apply theme to DOM and save to localStorage
  useEffect(() => {
    if (!mounted) return
    applyThemeToDOM(config)
    try {
      const serialized = JSON.stringify(config)
      // Skip identical writes so a cross-tab update does not echo back.
      if (localStorage.getItem(STORAGE_KEY) !== serialized) {
        localStorage.setItem(STORAGE_KEY, serialized)
      }
    } catch {
      // Storage blocked or full: the theme still applies for this session.
    }
  }, [config, mounted])

  const setPreset = useCallback((presetId: string) => {
    setConfig((prev) => ({ ...prev, presetId }))
  }, [])

  const setAmbient = useCallback((ambient: boolean) => {
    setConfig((prev) => ({ ...prev, ambient }))
  }, [])

  const setReduceMotion = useCallback((reduceMotion: boolean) => {
    setConfig((prev) => ({ ...prev, reduceMotion }))
  }, [])

  const setRefractionIntensity = useCallback((value: number) => {
    setConfig((prev) => ({
      ...prev,
      refractionIntensity: Math.min(MAX_REFRACTION, Math.max(MIN_REFRACTION, value))
    }))
  }, [])

  const reset = useCallback(() => {
    setConfig(defaultConfig)
  }, [])

  return (
    <ThemeStoreContext.Provider
      value={{
        config,
        setPreset,
        setAmbient,
        setReduceMotion,
        setRefractionIntensity,
        reset
      }}
    >
      {children}
    </ThemeStoreContext.Provider>
  )
}

export function useThemeStore() {
  const context = useContext(ThemeStoreContext)
  if (!context) {
    throw new Error('useThemeStore must be used within ThemeStoreProvider')
  }
  return context
}
