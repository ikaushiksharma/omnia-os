'use client'

import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext'
import {
  LexicalTypeaheadMenuPlugin,
  type TriggerFn
} from '@lexical/react/LexicalTypeaheadMenuPlugin'
import {
  $createTextNode,
  $getSelection,
  $isNodeSelection,
  COMMAND_PRIORITY_LOW,
  KEY_ENTER_COMMAND
} from 'lexical'
import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { EditorBridge, WikilinkItem } from '../bridge'
import { $createWikilinkNode, $isWikilinkNode } from '../nodes/wikilink-node'
import { WikilinkMenu } from '../suggestion/menus'
import { ItemOption, menuRenderer } from '../suggestion/typeahead'

export type { WikilinkItem } from '../bridge'

// Spaces are allowed inside a note title; brackets end the query.
const TRIGGER = /\[\[([^[\]]{0,75})$/

const triggerFn: TriggerFn = (text) => {
  const match = TRIGGER.exec(text)
  if (!match) return null
  return {
    leadOffset: match.index,
    matchingString: match[1] ?? '',
    replaceableString: match[0]
  }
}

/** `[[` opens the note picker; picking inserts an atomic link, or creates the note first. */
export function WikilinkPlugin({ bridge }: { bridge: RefObject<EditorBridge> }) {
  const [editor] = useLexicalComposerContext()
  const [query, setQuery] = useState<string | null>(null)
  const [items, setItems] = useState<WikilinkItem[]>([])
  const [loading, setLoading] = useState(false)
  const requestId = useRef(0)

  useEffect(() => {
    if (query === null) {
      setItems([])
      return
    }
    const id = ++requestId.current
    setLoading(true)
    void bridge.current
      .searchNotes(query)
      .catch(() => [] as WikilinkItem[])
      .then((found) => {
        // Slower earlier searches must not overwrite the current results.
        if (id !== requestId.current) return
        setItems(found)
        setLoading(false)
      })
  }, [query, bridge])

  const options = useMemo(
    () =>
      items.map(
        (item, i) =>
          new ItemOption(item, item.kind === 'note' ? `n${item.noteId}` : `c${item.label}-${i}`)
      ),
    [items]
  )

  const insert = useCallback(
    (noteId: number, label: string) => {
      editor.update(() => {
        const link = $createWikilinkNode(noteId, label)
        const selection = $getSelection()
        const space = $createTextNode(' ')
        if (selection) selection.insertNodes([link, space])
        space.select()
      })
    },
    [editor]
  )

  // Enter on a selected link opens it (⌘/Ctrl+Enter in a new tab).
  useEffect(
    () =>
      editor.registerCommand(
        KEY_ENTER_COMMAND,
        (event) => {
          const selection = $getSelection()
          if (!$isNodeSelection(selection)) return false
          const nodes = selection.getNodes()
          const link = nodes.length === 1 ? nodes[0] : null
          if (!$isWikilinkNode(link)) return false
          event?.preventDefault()
          bridge.current.openNote(link.getNoteId(), Boolean(event?.metaKey || event?.ctrlKey))
          return true
        },
        COMMAND_PRIORITY_LOW
      ),
    [editor, bridge]
  )

  return (
    <LexicalTypeaheadMenuPlugin<ItemOption<WikilinkItem>>
      options={options}
      onQueryChange={setQuery}
      triggerFn={triggerFn}
      anchorClassName="note-typeahead"
      onSelectOption={(option, nodeToRemove, closeMenu) => {
        editor.update(() => nodeToRemove?.remove())
        closeMenu()
        const item = option.item
        if (item.kind === 'note') {
          insert(item.noteId, item.label)
          return
        }
        void bridge.current.createNote(item.label).then((created) => {
          if (created) insert(created.noteId, created.label)
        })
      }}
      menuRenderFn={menuRenderer<WikilinkItem>((props) => (
        <WikilinkMenu {...props} query={query ?? ''} loading={loading && items.length === 0} />
      ))}
    />
  )
}
