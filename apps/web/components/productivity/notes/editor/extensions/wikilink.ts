import { mergeAttributes, Node } from '@tiptap/core'
import { NodeSelection, PluginKey } from '@tiptap/pm/state'
import { ReactNodeViewRenderer } from '@tiptap/react'
import Suggestion, { type SuggestionOptions } from '@tiptap/suggestion'
import { WikilinkView } from './wikilink-view'

export interface WikilinkAttrs {
  noteId: number
  label: string
}

/** A picker row: an existing note, or "create a note called …". */
export type WikilinkItem =
  | { kind: 'note'; noteId: number; label: string; excerpt?: string }
  | { kind: 'create'; label: string }

export interface WikilinkOptions {
  suggestion: Omit<SuggestionOptions<WikilinkItem>, 'editor'>
  onOpen: (noteId: number, newTab: boolean) => void
}

export const WikilinkPluginKey = new PluginKey('wikilinkSuggestion')

/**
 * An inline, atomic link to another note. Only the id is authoritative — the label is a
 * snapshot used when the target isn't loaded (exports, offline, deleted targets); the node view
 * shows the live title. The server derives note links from these nodes on every save.
 */
export const Wikilink = Node.create<WikilinkOptions>({
  name: 'wikilink',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,
  draggable: false,

  addOptions() {
    return {
      suggestion: { char: '[[' },
      onOpen: () => {}
    }
  },

  addAttributes() {
    return {
      noteId: {
        default: null,
        parseHTML: (el) => Number(el.getAttribute('data-note-id')) || null,
        renderHTML: (attrs) => ({ 'data-note-id': attrs.noteId })
      },
      label: {
        default: '',
        parseHTML: (el) => el.getAttribute('data-label') ?? el.textContent ?? '',
        renderHTML: (attrs) => ({ 'data-label': attrs.label })
      }
    }
  },

  parseHTML() {
    return [{ tag: 'a[data-wikilink]' }, { tag: 'span[data-wikilink]' }]
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      'a',
      mergeAttributes(
        {
          'data-wikilink': '',
          href: `/productivity/notes/${node.attrs.noteId}`,
          class: 'wikilink'
        },
        HTMLAttributes
      ),
      node.attrs.label
    ]
  },

  renderText({ node }) {
    return `[[${node.attrs.label}]]`
  },

  // Obsidian-compatible export.
  renderMarkdown: (node) => `[[${node.attrs?.label ?? ''}]]`,

  addNodeView() {
    return ReactNodeViewRenderer(WikilinkView, { as: 'span' })
  },

  addKeyboardShortcuts() {
    // Enter on a selected link opens it (⌘/Ctrl+Enter in a new tab).
    const openSelected = (newTab: boolean) => {
      const { selection } = this.editor.state
      if (selection instanceof NodeSelection && selection.node.type.name === this.name) {
        this.options.onOpen(Number(selection.node.attrs.noteId), newTab)
        return true
      }
      return false
    }
    return { Enter: () => openSelected(false), 'Mod-Enter': () => openSelected(true) }
  },

  addProseMirrorPlugins() {
    return [
      Suggestion<WikilinkItem>({
        editor: this.editor,
        pluginKey: WikilinkPluginKey,
        char: '[[',
        allowSpaces: true,
        allowedPrefixes: null,
        decorationClass: 'suggestion-query',
        ...this.options.suggestion
      })
    ]
  }
})
