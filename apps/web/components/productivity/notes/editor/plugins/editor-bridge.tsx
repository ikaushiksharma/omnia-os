'use client'

import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext'
import { HISTORY_MERGE_TAG } from 'lexical'
import { useEffect } from 'react'
import { createEditorHandle, type NoteEditorHandle, SILENT_TAG } from '../handle'

/** Connects the composer to the page: hands over the editor, reports edits, toggles read-only. */
export function EditorBridgePlugin({
  editable,
  onReady,
  onChange
}: {
  editable: boolean
  onReady: (handle: NoteEditorHandle | null) => void
  onChange: () => void
}) {
  const [editor] = useLexicalComposerContext()

  useEffect(() => {
    onReady(createEditorHandle(editor))
    return () => onReady(null)
  }, [editor, onReady])

  useEffect(() => {
    if (editor.isEditable() !== editable) editor.setEditable(editable)
  }, [editor, editable])

  useEffect(
    () =>
      editor.registerUpdateListener(({ dirtyElements, dirtyLeaves, prevEditorState, tags }) => {
        // Selection-only updates, the initial load and our own writes are not user edits.
        if (dirtyElements.size === 0 && dirtyLeaves.size === 0) return
        if (tags.has(SILENT_TAG) || tags.has(HISTORY_MERGE_TAG) || prevEditorState.isEmpty()) return
        onChange()
      }),
    [editor, onChange]
  )

  return null
}
