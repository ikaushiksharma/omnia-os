import { $generateNodesFromMarkdownString } from '@lexical/markdown'
import type { DocNode } from '@repo/core'
import { $getRoot, HISTORY_MERGE_TAG, type LexicalEditor } from 'lexical'
import { $lexicalToPm, $pmToLexical } from './doc'
import { $noteMarkdown, NOTE_TRANSFORMERS } from './plugins/markdown-transformers'

/** Marks updates the app made itself, so they never mark the note dirty or trigger a save. */
export const SILENT_TAG = 'omnia-silent'

/**
 * What the rest of the app uses the editor for. Everything speaks the stored ProseMirror shape;
 * Lexical stays behind this handle.
 */
export interface NoteEditorHandle {
  editor: LexicalEditor
  /** The document in the stored format. */
  getDoc(): DocNode
  /** Replaces the document without marking the note dirty (server copies, draft recovery). */
  setDoc(doc: DocNode): void
  /** Focuses the body and puts the caret at the very start, synchronously. */
  focusStart(): void
  getMarkdown(): string
  /** Appends parsed Markdown at the end of the note. Returns false if there was nothing to add. */
  appendMarkdown(markdown: string): boolean
}

export function createEditorHandle(editor: LexicalEditor): NoteEditorHandle {
  return {
    editor,

    getDoc: () => editor.getEditorState().read($lexicalToPm),

    setDoc(doc) {
      editor.update(
        () => {
          const root = $getRoot()
          root.clear()
          root.append(...$pmToLexical(doc))
        },
        { tag: [SILENT_TAG, HISTORY_MERGE_TAG] }
      )
    },

    focusStart() {
      // Focus the DOM first: scheduling it would let a fast typist's next key land in the title.
      editor.getRootElement()?.focus({ preventScroll: true })
      editor.update(() => $getRoot().selectStart(), { discrete: true })
    },

    getMarkdown: () => editor.getEditorState().read(() => $noteMarkdown()),

    appendMarkdown(markdown) {
      let added = false
      editor.update(
        () => {
          const nodes = $generateNodesFromMarkdownString(markdown, NOTE_TRANSFORMERS)
          if (nodes.length === 0) return
          added = true
          const root = $getRoot()
          root.append(...nodes)
          root.selectEnd()
        },
        { discrete: true }
      )
      return added
    }
  }
}
