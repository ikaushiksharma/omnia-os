'use client'

import { $isCodeNode } from '@lexical/code'
import { $isLinkNode } from '@lexical/link'
import { $isListNode, ListNode } from '@lexical/list'
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext'
import { $isHeadingNode, $isQuoteNode } from '@lexical/rich-text'
import { $isTableNode } from '@lexical/table'
import { $findMatchingParent, $getNearestNodeOfType, mergeRegister } from '@lexical/utils'
import {
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  CAN_REDO_COMMAND,
  CAN_UNDO_COMMAND,
  COMMAND_PRIORITY_CRITICAL,
  type ElementNode,
  type LexicalNode,
  SELECTION_CHANGE_COMMAND
} from 'lexical'
import { useEffect, useState } from 'react'
import { $isCalcBlockNode, $isCalcLineNode } from '../nodes/calc-node'

export type BlockType = 'paragraph' | 'h1' | 'h2' | 'h3' | 'blockquote' | 'codeBlock' | 'calcBlock'

export interface ToolbarState {
  block: BlockType
  bullet: boolean
  ordered: boolean
  task: boolean
  table: boolean
  bold: boolean
  italic: boolean
  underline: boolean
  strike: boolean
  code: boolean
  highlight: boolean
  link: boolean
  canUndo: boolean
  canRedo: boolean
}

const EMPTY: ToolbarState = {
  block: 'paragraph',
  bullet: false,
  ordered: false,
  task: false,
  table: false,
  bold: false,
  italic: false,
  underline: false,
  strike: false,
  code: false,
  highlight: false,
  link: false,
  canUndo: false,
  canRedo: false
}

/** The nearest block-level ancestor, with a calc line reported as its block. */
export function $blockOf(node: LexicalNode): ElementNode | null {
  const isBlock = (candidate: LexicalNode) => $isElementNode(candidate) && !candidate.isInline()
  const block = isBlock(node) ? (node as ElementNode) : $findMatchingParent(node, isBlock)
  if (!$isElementNode(block)) return null
  return $isCalcLineNode(block) ? block.getParent() : block
}

function blockType(block: ElementNode | null): BlockType {
  if ($isHeadingNode(block)) {
    const tag = block.getTag()
    return tag === 'h1' || tag === 'h2' || tag === 'h3' ? tag : 'paragraph'
  }
  if ($isQuoteNode(block)) return 'blockquote'
  if ($isCodeNode(block)) return 'codeBlock'
  if ($isCalcBlockNode(block)) return 'calcBlock'
  return 'paragraph'
}

/** What the toolbar and the selection menu need to render: one listener, one read per update. */
export function useToolbarState(): ToolbarState {
  const [editor] = useLexicalComposerContext()
  const [state, setState] = useState<ToolbarState>(EMPTY)

  useEffect(() => {
    const read = () =>
      setState((previous) => {
        const next = editor.getEditorState().read((): ToolbarState | null => {
          const selection = $getSelection()
          if (!$isRangeSelection(selection)) return null
          const anchor = selection.anchor.getNode()
          const list = $getNearestNodeOfType<ListNode>(anchor, ListNode)
          const listType = $isListNode(list) ? list.getListType() : null
          return {
            ...previous,
            block: blockType($blockOf(anchor)),
            bullet: listType === 'bullet',
            ordered: listType === 'number',
            task: listType === 'check',
            table: $findMatchingParent(anchor, $isTableNode) !== null,
            bold: selection.hasFormat('bold'),
            italic: selection.hasFormat('italic'),
            underline: selection.hasFormat('underline'),
            strike: selection.hasFormat('strikethrough'),
            code: selection.hasFormat('code'),
            highlight: selection.hasFormat('highlight'),
            link: $isLinkNode(anchor) || $findMatchingParent(anchor, $isLinkNode) !== null
          }
        })
        return next ?? previous
      })

    read()
    return mergeRegister(
      editor.registerUpdateListener(read),
      editor.registerCommand(
        SELECTION_CHANGE_COMMAND,
        () => {
          read()
          return false
        },
        COMMAND_PRIORITY_CRITICAL
      ),
      editor.registerCommand(
        CAN_UNDO_COMMAND,
        (canUndo) => {
          setState((previous) =>
            previous.canUndo === canUndo ? previous : { ...previous, canUndo }
          )
          return false
        },
        COMMAND_PRIORITY_CRITICAL
      ),
      editor.registerCommand(
        CAN_REDO_COMMAND,
        (canRedo) => {
          setState((previous) =>
            previous.canRedo === canRedo ? previous : { ...previous, canRedo }
          )
          return false
        },
        COMMAND_PRIORITY_CRITICAL
      )
    )
  }, [editor])

  return state
}
