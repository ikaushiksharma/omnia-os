'use client'

import { cn } from '@repo/ui/lib/utils'
import { useLayoutEffect, useRef } from 'react'

/**
 * One highlight that slides to whichever control is active, instead of a background that
 * jumps. Put it first inside a `relative` container and mark the active control with
 * `data-pill-target`. It follows the DOM, so it works for tabs, links and toggles alike.
 */
export function ActivePill({ active, className }: { active: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const pill = ref.current
    const box = pill?.parentElement
    if (!pill || !box) return

    const place = () => {
      const target = box.querySelector<HTMLElement>(active)
      pill.hidden = !target
      if (!target) return
      // Offsets rather than rects: a parent that is still scaling in would skew a rect.
      let x = 0
      let y = 0
      for (let el: HTMLElement | null = target; el && el !== box; ) {
        x += el.offsetLeft
        y += el.offsetTop
        el = el.offsetParent as HTMLElement | null
      }
      pill.style.transform = `translate(${x}px, ${y}px)`
      pill.style.width = `${target.offsetWidth}px`
      pill.style.height = `${target.offsetHeight}px`
    }

    place()
    box.dataset.pill = ''
    // Only slides after the first placement, so opening a page doesn't animate it.
    const frame = requestAnimationFrame(() => {
      pill.dataset.ready = ''
    })
    const changes = new MutationObserver(place)
    changes.observe(box, {
      subtree: true,
      childList: true,
      attributeFilter: ['data-state', 'data-active', 'aria-pressed']
    })
    const resize = new ResizeObserver(place)
    resize.observe(box)
    return () => {
      cancelAnimationFrame(frame)
      changes.disconnect()
      resize.disconnect()
      delete box.dataset.pill
      delete pill.dataset.ready
    }
  }, [active])

  return <span ref={ref} aria-hidden hidden className={cn('ui-pill', className)} />
}
