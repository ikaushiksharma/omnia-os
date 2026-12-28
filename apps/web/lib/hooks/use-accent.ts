import { useEffect, useState } from 'react'

export interface Accent {
  primary: string
  secondary: string
  dark: boolean
}

/** The chosen theme's colors as plain values, for canvases that can't read CSS variables. */
export function useAccent(): Accent | null {
  const [accent, setAccent] = useState<Accent | null>(null)

  useEffect(() => {
    const root = document.documentElement
    const read = () => {
      const style = getComputedStyle(root)
      const next = {
        primary: style.getPropertyValue('--primary').trim(),
        secondary: style.getPropertyValue('--secondary').trim(),
        dark: root.classList.contains('dark')
      }
      setAccent((old) =>
        old?.primary === next.primary && old.secondary === next.secondary && old.dark === next.dark
          ? old
          : next
      )
    }
    const observer = new MutationObserver(read)
    observer.observe(root, { attributeFilter: ['class', 'data-theme'] })
    read()
    return () => observer.disconnect()
  }, [])

  return accent
}
