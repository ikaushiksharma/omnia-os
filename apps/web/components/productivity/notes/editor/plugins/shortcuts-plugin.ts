'use client'

import { ListNode } from '@lexical/list'
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext'
import { $getNearestNodeOfType, mergeRegister } from '@lexical/utils'
import {
  $getRoot,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  COMMAND_PRIORITY_HIGH,
  COMMAND_PRIORITY_LOW,
  INDENT_CONTENT_COMMAND,
  KEY_ARROW_UP_COMMAND,
  KEY_DOWN_COMMAND,
  KEY_TAB_COMMAND,
  OUTDENT_CONTENT_COMMAND
} from 'lexical'
import { useEffect, useRef } from 'react'

export interface EditorShortcuts {
  /** ⌘S */
  onSave: () => void
  /** ⌘F */
  onFind: () => void
  /** ⌘K — editor-scoped, so the global search keeps ⌘K everywhere else. */
  onLink: () => void
  /** ↑ at the very start of the body. */
  onExitTop?: () => void
}

export function ShortcutsPlugin(shortcuts: EditorShortcuts) {
  const [editor] = useLexicalComposerContext()
  const latest = useRef(shortcuts)
  latest.current = shortcuts

  useEffect(
    () =>
      mergeRegister(
        editor.registerCommand(
          KEY_DOWN_COMMAND,
          (event: KeyboardEvent) => {
            if (!(event.metaKey || event.ctrlKey) || event.altKey) return false
            switch (event.key.toLowerCase()) {
              case 's':
                event.preventDefault()
                latest.current.onSave()
                return true
              case 'f':
                event.preventDefault()
                latest.current.onFind()
                return true
              case 'k':
                event.preventDefault()
                event.stopPropagation()
                latest.current.onLink()
                return true
              default:
                return false
            }
          },
          COMMAND_PRIORITY_HIGH
        ),
        editor.registerCommand(
          KEY_ARROW_UP_COMMAND,
          (event: KeyboardEvent) => {
            const onExitTop = latest.current.onExitTop
            if (!onExitTop) return false
            const selection = $getSelection()
            if (!$isRangeSelection(selection) || !selection.isCollapsed()) return false
            if (selection.anchor.offset !== 0) return false
            const first = $getRoot().getFirstChild()
            if (!first || selection.anchor.getNode().getTopLevelElement() !== first) return false
            const start = $isElementNode(first) ? first.getFirstDescendant() : first
            if (start !== null && selection.anchor.getNode() !== start) return false
            event.preventDefault()
            onExitTop()
            return true
          },
          COMMAND_PRIORITY_LOW
        ),
        editor.registerCommand(
          KEY_TAB_COMMAND,
          (event: KeyboardEvent) => {
            // Tab only nests list items. Everywhere else it stays a focus key, so the editor
            // never traps keyboard users.
            const selection = $getSelection()
            if (!$isRangeSelection(selection)) return false
            if (!$getNearestNodeOfType(selection.anchor.getNode(), ListNode)) return false
            event.preventDefault()
            editor.dispatchCommand(
              event.shiftKey ? OUTDENT_CONTENT_COMMAND : INDENT_CONTENT_COMMAND,
              undefined
            )
            return true
          },
          COMMAND_PRIORITY_LOW
        )
      ),
    [editor]
  )

  return null
}
