'use client'

import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext'
import {
  $createRangeSelection,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $isTextNode,
  $setSelection,
  type LexicalNode,
  type PointType
} from 'lexical'
import { useEffect } from 'react'

/**
 * Chrome's double-click can produce selections that straddle a block boundary without really
 * selecting anything on one side of it:
 *   - on the last word of a block, it selects through the line break into offset 0 of the next;
 *   - in the empty space right of a line, it selects the next word — in the *next* block —
 *     starting from the very end of this one.
 * Typing over either deletes the boundary and merges the blocks (a calc or code block's lines
 * end up inside the paragraph above).
 *
 * The empty side is trimmed off so the selection covers only what was actually highlighted.
 * Only double-clicks are inspected; keyboard selections are never touched.
 */

type Anchor = { node: LexicalNode; offset: number; type: 'text' | 'element' }

const point = (node: LexicalNode, offset: number, type: 'text' | 'element'): Anchor => ({
  node,
  offset,
  type
})

function atBlockStart(p: PointType): boolean {
  const block = p.getNode().getTopLevelElement()
  if (!block) return false
  const first = $isElementNode(block) ? block.getFirstDescendant() : block
  if (first === null) return p.offset === 0
  return p.getNode().is(first) && p.offset === 0
}

function atBlockEnd(p: PointType): boolean {
  const block = p.getNode().getTopLevelElement()
  if (!block) return false
  const last = $isElementNode(block) ? block.getLastDescendant() : block
  if (last === null) return p.offset === 0
  if (!p.getNode().is(last)) return false
  if ($isTextNode(last)) return p.offset === last.getTextContentSize()
  return $isElementNode(last) ? p.offset === last.getChildrenSize() : true
}

function endOf(node: LexicalNode): Anchor | null {
  const last = $isElementNode(node) ? node.getLastDescendant() : node
  if ($isTextNode(last)) return point(last, last.getTextContentSize(), 'text')
  if ($isElementNode(node)) return point(node, node.getChildrenSize(), 'element')
  return null
}

function startOf(node: LexicalNode): Anchor | null {
  const first = $isElementNode(node) ? node.getFirstDescendant() : node
  if ($isTextNode(first)) return point(first, 0, 'text')
  if ($isElementNode(node)) return point(node, 0, 'element')
  return null
}

function $trimBoundarySelection(): void {
  const selection = $getSelection()
  if (!$isRangeSelection(selection) || selection.isCollapsed()) return
  const backward = selection.isBackward()
  const head = backward ? selection.focus : selection.anchor
  const tail = backward ? selection.anchor : selection.focus
  const headBlock = head.getNode().getTopLevelElement()
  const tailBlock = tail.getNode().getTopLevelElement()
  if (!headBlock || !tailBlock || headBlock.is(tailBlock)) return

  let start: Anchor = point(head.getNode(), head.offset, head.type)
  let end: Anchor = point(tail.getNode(), tail.offset, tail.type)
  let trimmed = false

  // Ends at the very start of a later block → end at the close of the previous one.
  if (atBlockStart(tail)) {
    const previous = tailBlock.getPreviousSibling()
    const moved = previous && endOf(previous)
    if (moved) {
      end = moved
      trimmed = true
    }
  }
  // Starts at the very end of a block → start where the selected text actually begins.
  if (atBlockEnd(head)) {
    const next = headBlock.getNextSibling()
    const moved = next && startOf(next)
    if (moved) {
      start = moved
      trimmed = true
    }
  }
  if (!trimmed) return

  const next = $createRangeSelection()
  const [from, to] = backward ? [end, start] : [start, end]
  next.anchor.set(from.node.getKey(), from.offset, from.type)
  next.focus.set(to.node.getKey(), to.offset, to.type)
  // Nothing was really selected: leave a caret where the double-click happened.
  if (next.getTextContent().length === 0) {
    next.focus.set(from.node.getKey(), from.offset, from.type)
  }
  $setSelection(next)
}

export function SelectionGuardPlugin() {
  const [editor] = useLexicalComposerContext()

  useEffect(() => {
    const onDoubleClick = () => {
      // After the browser has set its own selection and Lexical has read it back.
      requestAnimationFrame(() => editor.update($trimBoundarySelection))
    }
    return editor.registerRootListener((root, previous) => {
      previous?.removeEventListener('dblclick', onDoubleClick)
      root?.addEventListener('dblclick', onDoubleClick)
    })
  }, [editor])

  return null
}

export { $trimBoundarySelection }
