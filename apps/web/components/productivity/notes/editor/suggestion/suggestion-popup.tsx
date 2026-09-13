'use client'

import { autoUpdate, computePosition, flip, offset, shift } from '@floating-ui/dom'
import { ReactRenderer } from '@tiptap/react'
import type { SuggestionKeyDownProps, SuggestionOptions, SuggestionProps } from '@tiptap/suggestion'
import type { ComponentType } from 'react'
import type { SuggestionListHandle } from './suggestion-list'

/**
 * Builds a Suggestion `render()` that mounts `Component` in a floating layer anchored to the
 * trigger text. TipTap 3 no longer ships tippy, so positioning is done with floating-ui.
 */
export function floatingSuggestion<I, P extends object>(
  Component: ComponentType<P & { ref?: React.Ref<SuggestionListHandle> }>,
  mapProps: (props: SuggestionProps<I>) => P
): NonNullable<SuggestionOptions<I>['render']> {
  return () => {
    let renderer: ReactRenderer<SuggestionListHandle, P> | null = null
    let cleanup: (() => void) | null = null
    let rect: (() => DOMRect | null) | null | undefined

    const reference = {
      getBoundingClientRect: () => rect?.() ?? new DOMRect()
    }

    const position = () => {
      const el = renderer?.element as HTMLElement | undefined
      if (!el) return
      void computePosition(reference, el, {
        placement: 'bottom-start',
        strategy: 'fixed',
        middleware: [offset(6), flip({ padding: 8 }), shift({ padding: 8 })]
      }).then(({ x, y }) => {
        el.style.left = `${x}px`
        el.style.top = `${y}px`
      })
    }

    const destroy = () => {
      cleanup?.()
      cleanup = null
      renderer?.element.remove()
      renderer?.destroy()
      renderer = null
    }

    return {
      onStart: (props) => {
        rect = props.clientRect
        renderer = new ReactRenderer(Component, { props: mapProps(props), editor: props.editor })
        const el = renderer.element as HTMLElement
        Object.assign(el.style, { position: 'fixed', zIndex: '60', left: '0px', top: '0px' })
        document.body.appendChild(el)
        cleanup = autoUpdate(reference as Element, el, position)
        position()
      },
      onUpdate: (props) => {
        rect = props.clientRect
        renderer?.updateProps(mapProps(props))
        position()
      },
      onKeyDown: (props: SuggestionKeyDownProps) => {
        if (props.event.key === 'Escape') {
          destroy()
          return true
        }
        return renderer?.ref?.onKeyDown(props.event) ?? false
      },
      onExit: destroy
    }
  }
}
