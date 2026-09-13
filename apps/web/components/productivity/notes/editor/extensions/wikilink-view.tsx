'use client'

import { NodeViewWrapper, type ReactNodeViewProps } from '@tiptap/react'
import { useWikilinkContext } from './wikilink-context'

/**
 * Renders `[[Title]]` with the target's *current* title, so renaming a note updates every link
 * to it without rewriting other notes. Trashed or deleted targets are shown struck through.
 */
export function WikilinkView({ node, selected }: ReactNodeViewProps) {
  const { refs, open } = useWikilinkContext()
  const noteId = Number(node.attrs.noteId)
  const ref = refs.get(noteId)
  const label = ref?.title ?? (node.attrs.label as string)
  const missing = refs.size > 0 && !ref
  const status = ref?.trashed ? ' (in trash)' : missing ? ' (deleted)' : ''

  return (
    <NodeViewWrapper as="span" data-wikilink="" data-note-id={noteId}>
      <a
        href={`/productivity/notes/${noteId}`}
        className={`wikilink${ref?.trashed || missing ? ' is-missing' : ''}${selected ? ' ProseMirror-selectednode' : ''}`}
        title={`Open “${label}”${status}. ⌘-click for a new tab`}
        contentEditable={false}
        draggable={false}
        onClick={(e) => {
          e.preventDefault()
          open(noteId, e.metaKey || e.ctrlKey)
        }}
      >
        {label}
      </a>
    </NodeViewWrapper>
  )
}
