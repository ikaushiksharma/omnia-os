'use client'

import type { NoteRef } from '@repo/api-client'
import type { DocNode } from '@repo/core'
import type { Editor } from '@tiptap/core'
import { EditorContent, useEditor } from '@tiptap/react'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { SelectionMenu } from './bubble-menu'
import { buildExtensions, type EditorBridge } from './extensions'
import { WikilinkContext } from './extensions/wikilink-context'
import { FindBar } from './find-bar'
import { EditorToolbar } from './toolbar'

export interface NoteEditorProps {
  /** Only read on mount — the editor owns the document afterwards (the autosave hook syncs). */
  initialContent: DocNode
  editable: boolean
  autofocus: boolean
  bridge: EditorBridge
  refs: Map<number, NoteRef>
  onReady: (editor: Editor | null) => void
  onChange: () => void
  /** ⌘S */
  onSave: () => void
  /** ↑ at the very start of the body moves to the title. */
  onExitTop?: () => void
  toolbarExtra?: ReactNode
}

export function NoteEditor({
  initialContent,
  editable,
  autofocus,
  bridge,
  refs,
  onReady,
  onChange,
  onSave,
  onExitTop,
  toolbarExtra
}: NoteEditorProps) {
  const bridgeRef = useRef(bridge)
  const callbacks = useRef({ onChange, onSave, onExitTop })
  useEffect(() => {
    bridgeRef.current = bridge
    callbacks.current = { onChange, onSave, onExitTop }
  })
  const [findOpen, setFindOpen] = useState(false)
  const [linkRequest, setLinkRequest] = useState(0)

  // Built once: extensions reach the page through refs, so re-renders never rebuild the schema.
  const extensions = useMemo(() => buildExtensions(bridgeRef), [])

  const editor = useEditor({
    extensions,
    content: initialContent,
    editable,
    immediatelyRender: false,
    // Existing notes open without stealing focus from the title or the list.
    autofocus: autofocus ? 'start' : false,
    shouldRerenderOnTransaction: false,
    editorProps: {
      attributes: {
        'aria-label': 'Note body',
        role: 'textbox',
        'aria-multiline': 'true',
        spellcheck: 'true'
      },
      handleKeyDown: (view, event) => {
        const mod = event.metaKey || event.ctrlKey
        const key = event.key.toLowerCase()
        if (mod && key === 's') {
          event.preventDefault()
          callbacks.current.onSave()
          return true
        }
        if (mod && key === 'f') {
          event.preventDefault()
          setFindOpen(true)
          return true
        }
        if (mod && key === 'k') {
          // Editor-scoped: the global search keeps ⌘K everywhere else.
          event.preventDefault()
          event.stopPropagation()
          setLinkRequest((n) => n + 1)
          return true
        }
        if (
          event.key === 'ArrowUp' &&
          view.state.selection.from <= 1 &&
          callbacks.current.onExitTop
        ) {
          event.preventDefault()
          callbacks.current.onExitTop()
          return true
        }
        return false
      }
    },
    onUpdate: () => callbacks.current.onChange()
  })

  useEffect(() => {
    onReady(editor)
    return () => onReady(null)
  }, [editor, onReady])

  useEffect(() => {
    // setEditable emits an "update" by default, which would mark the note dirty and save it
    // just for being opened.
    if (editor && editor.isEditable !== editable) editor.setEditable(editable, false)
  }, [editor, editable])

  const wikilinks = useMemo(
    () => ({
      refs,
      open: (noteId: number, newTab: boolean) => bridgeRef.current.openNote(noteId, newTab)
    }),
    [refs]
  )

  return (
    <div className="tiptap-editor">
      {editor && editable && (
        <EditorToolbar editor={editor} onFind={() => setFindOpen(true)} extra={toolbarExtra} />
      )}
      {editor && findOpen && <FindBar editor={editor} onClose={() => setFindOpen(false)} />}
      {editor && editable && <SelectionMenu editor={editor} linkRequest={linkRequest} />}
      <WikilinkContext.Provider value={wikilinks}>
        <EditorContent editor={editor} />
      </WikilinkContext.Provider>
    </div>
  )
}
