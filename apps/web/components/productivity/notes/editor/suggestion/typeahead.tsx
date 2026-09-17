'use client'

import { MenuOption, type MenuRenderFn } from '@lexical/react/LexicalTypeaheadMenuPlugin'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'

/** A typeahead option carrying the item it stands for. */
export class ItemOption<I> extends MenuOption {
  constructor(
    readonly item: I,
    key: string
  ) {
    super(key)
  }
}

/**
 * Wraps a list component as a Lexical `menuRenderFn`. The plugin owns the anchor element (it
 * follows the caret) and the keyboard; the list only has to render.
 */
export function menuRenderer<I>(
  render: (props: {
    items: I[]
    active: number
    onActivate: (index: number) => void
    onSelect: (index: number) => void
  }) => ReactNode
): MenuRenderFn<ItemOption<I>> {
  return (anchorRef, { selectedIndex, selectOptionAndCleanUp, setHighlightedIndex, options }) => {
    if (!anchorRef.current) return null
    return createPortal(
      render({
        items: options.map((option) => option.item),
        active: selectedIndex ?? 0,
        onActivate: setHighlightedIndex,
        onSelect: (index) => {
          const option = options[index]
          if (option) selectOptionAndCleanUp(option)
        }
      }),
      anchorRef.current
    )
  }
}
