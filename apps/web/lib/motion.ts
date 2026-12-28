import { flushSync } from 'react-dom'

/**
 * Whether a change should move right now. Keyboard actions never wait on motion, and both the
 * system's and Omnia's reduced motion settings switch it off.
 */
export function canAnimate() {
  const { inputMethod, reduceMotion } = document.documentElement.dataset
  return (
    inputMethod !== 'keyboard' &&
    reduceMotion === undefined &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/** Cross-fades the whole window around a change that restyles all of it, like the theme. */
export function crossFade(change: () => void) {
  if (canAnimate() && 'startViewTransition' in document) {
    document.startViewTransition(() => flushSync(change))
  } else change()
}
