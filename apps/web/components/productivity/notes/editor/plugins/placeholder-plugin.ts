'use client'

import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext'
import { $isHeadingNode } from '@lexical/rich-text'
import { mergeRegister } from '@lexical/utils'
import {
  $getRoot,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  type ElementNode,
  type LexicalNode
} from 'lexical'
import { useEffect } from 'react'

export const NOTE_PLACEHOLDER = 'Type / for blocks, [[ to link a note, : for emoji'

const PLACEHOLDER_BLOCKS = new Set(['paragraph', 'heading', 'quote'])

function isEmptyBlock(node: LexicalNode | null): node is ElementNode {
  return (
    $isElementNode(node) &&
    PLACEHOLDER_BLOCKS.has(node.getType()) &&
    node.getChildrenSize() === 0 &&
    !node.isInline()
  )
}

function hint(node: ElementNode): string {
  return $isHeadingNode(node) ? `Heading ${node.getTag().slice(1)}` : NOTE_PLACEHOLDER
}

/**
 * A placeholder on the block the caret is in — Lexical's own placeholder only covers an entirely
 * empty editor. The text is rendered by CSS generated content, so it never enters the document.
 */
export function PlaceholderPlugin() {
  const [editor] = useLexicalComposerContext()

  useEffect(() => {
    let current: HTMLElement | null = null

    const clear = () => {
      current?.removeAttribute('data-placeholder')
      current = null
    }

    const apply = () => {
      const next = editor.getEditorState().read(() => {
        const selection = $getSelection()
        if ($isRangeSelection(selection) && selection.isCollapsed()) {
          const block = selection.anchor.getNode().getTopLevelElement()
          if (isEmptyBlock(block)) return { key: block.getKey(), text: hint(block) }
        }
        // Nothing focused: an untouched note still says what to do.
        const root = $getRoot()
        const first = root.getFirstChild()
        if (root.getChildrenSize() === 1 && isEmptyBlock(first)) {
          return { key: first.getKey(), text: hint(first) }
        }
        return null
      })
      const element = next && editor.getElementByKey(next.key)
      if (
        element === current &&
        (!element || element.getAttribute('data-placeholder') === next?.text)
      ) {
        return
      }
      clear()
      if (element && next) {
        element.setAttribute('data-placeholder', next.text)
        current = element
      }
    }

    apply()
    return mergeRegister(
      editor.registerUpdateListener(apply),
      editor.registerEditableListener(apply),
      clear
    )
  }, [editor])

  return null
}
