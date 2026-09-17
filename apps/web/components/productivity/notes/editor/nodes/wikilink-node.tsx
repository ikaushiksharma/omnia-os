'use client'

import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext'
import { useLexicalNodeSelection } from '@lexical/react/useLexicalNodeSelection'
import {
  $applyNodeReplacement,
  DecoratorNode,
  type DOMConversionMap,
  type DOMExportOutput,
  type LexicalNode,
  type LexicalUpdateJSON,
  type NodeKey,
  type SerializedLexicalNode,
  type Spread
} from 'lexical'
import type { JSX } from 'react'
import { useWikilinkContext } from './wikilink-context'

export type SerializedWikilinkNode = Spread<
  { noteId: number; label: string },
  SerializedLexicalNode
>

/**
 * An inline, atomic link to another note. Only the id is authoritative — the label is a
 * snapshot used when the target isn't loaded (exports, offline, deleted targets); the decorator
 * shows the live title. The server derives note links from these nodes on every save.
 */
export class WikilinkNode extends DecoratorNode<JSX.Element> {
  __noteId: number
  __label: string

  static getType(): string {
    return 'wikilink'
  }

  static clone(node: WikilinkNode): WikilinkNode {
    return new WikilinkNode(node.__noteId, node.__label, node.__key)
  }

  constructor(noteId: number, label: string, key?: NodeKey) {
    super(key)
    this.__noteId = noteId
    this.__label = label
  }

  static importJSON(serialized: SerializedWikilinkNode): WikilinkNode {
    return $createWikilinkNode(serialized.noteId, serialized.label).updateFromJSON(serialized)
  }

  updateFromJSON(serialized: LexicalUpdateJSON<SerializedWikilinkNode>): this {
    const self = super.updateFromJSON(serialized)
    self.__noteId = serialized.noteId
    self.__label = serialized.label
    return self
  }

  exportJSON(): SerializedWikilinkNode {
    return { ...super.exportJSON(), noteId: this.__noteId, label: this.__label }
  }

  static importDOM(): DOMConversionMap | null {
    const convert = (el: HTMLElement) => ({
      node: $createWikilinkNode(
        Number(el.getAttribute('data-note-id')) || 0,
        el.getAttribute('data-label') ?? el.textContent ?? ''
      )
    })
    return {
      a: (el) => (el.hasAttribute('data-wikilink') ? { conversion: convert, priority: 2 } : null),
      span: (el) => (el.hasAttribute('data-wikilink') ? { conversion: convert, priority: 2 } : null)
    }
  }

  exportDOM(): DOMExportOutput {
    const a = document.createElement('a')
    a.setAttribute('data-wikilink', '')
    a.setAttribute('data-note-id', String(this.__noteId))
    a.setAttribute('data-label', this.__label)
    a.setAttribute('href', `/productivity/notes/${this.__noteId}`)
    a.className = 'wikilink'
    a.textContent = this.__label
    return { element: a }
  }

  createDOM(): HTMLElement {
    const span = document.createElement('span')
    span.setAttribute('data-wikilink', '')
    span.setAttribute('data-note-id', String(this.__noteId))
    return span
  }

  updateDOM(prev: WikilinkNode, dom: HTMLElement): boolean {
    if (prev.__noteId !== this.__noteId) dom.setAttribute('data-note-id', String(this.__noteId))
    return false
  }

  isInline(): boolean {
    return true
  }

  isKeyboardSelectable(): boolean {
    return true
  }

  getNoteId(): number {
    return this.__noteId
  }

  getLabel(): string {
    return this.__label
  }

  /** Matches the old ProseMirror `renderText`, so copying as plain text stays Obsidian-shaped. */
  getTextContent(): string {
    return `[[${this.__label}]]`
  }

  decorate(): JSX.Element {
    return <WikilinkView nodeKey={this.__key} noteId={this.__noteId} label={this.__label} />
  }
}

export function $createWikilinkNode(noteId: number, label: string): WikilinkNode {
  return $applyNodeReplacement(new WikilinkNode(noteId, label))
}

export function $isWikilinkNode(node: LexicalNode | null | undefined): node is WikilinkNode {
  return node instanceof WikilinkNode
}

/**
 * Renders `[[Title]]` with the target's *current* title, so renaming a note updates every link
 * to it without rewriting other notes. Trashed or deleted targets are shown struck through.
 */
function WikilinkView({
  nodeKey,
  noteId,
  label: stored
}: {
  nodeKey: NodeKey
  noteId: number
  label: string
}) {
  const [editor] = useLexicalComposerContext()
  const [selected] = useLexicalNodeSelection(nodeKey)
  const { refs, open } = useWikilinkContext()
  const ref = refs.get(noteId)
  const label = ref?.title ?? stored
  const missing = refs.size > 0 && !ref
  const status = ref?.trashed ? ' (in trash)' : missing ? ' (deleted)' : ''

  return (
    <a
      href={`/productivity/notes/${noteId}`}
      className={`wikilink${ref?.trashed || missing ? ' is-missing' : ''}${selected ? ' is-selected' : ''}`}
      title={`Open “${label}”${status}. ⌘-click for a new tab`}
      draggable={false}
      onClick={(e) => {
        e.preventDefault()
        open(noteId, e.metaKey || e.ctrlKey)
        editor.focus()
      }}
    >
      {label}
    </a>
  )
}
