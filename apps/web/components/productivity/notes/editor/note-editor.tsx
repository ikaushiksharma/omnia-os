'use client'

import { registerCodeHighlighting } from '@lexical/code'
import { AutoFocusPlugin } from '@lexical/react/LexicalAutoFocusPlugin'
import { AutoLinkPlugin, createLinkMatcherWithRegExp } from '@lexical/react/LexicalAutoLinkPlugin'
import { CheckListPlugin } from '@lexical/react/LexicalCheckListPlugin'
import { ClickableLinkPlugin } from '@lexical/react/LexicalClickableLinkPlugin'
import { LexicalComposer } from '@lexical/react/LexicalComposer'
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext'
import { ContentEditable } from '@lexical/react/LexicalContentEditable'
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary'
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin'
import { HorizontalRulePlugin } from '@lexical/react/LexicalHorizontalRulePlugin'
import { LinkPlugin } from '@lexical/react/LexicalLinkPlugin'
import { ListPlugin } from '@lexical/react/LexicalListPlugin'
import { MarkdownShortcutPlugin } from '@lexical/react/LexicalMarkdownShortcutPlugin'
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin'
import { TablePlugin } from '@lexical/react/LexicalTablePlugin'
import type { NoteRef } from '@repo/api-client'
import type { DocNode } from '@repo/core'
import { $getRoot } from 'lexical'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import type { EditorBridge } from './bridge'
import { SelectionMenu } from './bubble-menu'
import { $pmToLexical, hasEmojiNodes, isEmojiLoaded, loadEmoji } from './doc'
import { NOTE_NODES, NOTE_THEME } from './editor-config'
import { FindBar } from './find-bar'
import type { NoteEditorHandle } from './handle'
import { WikilinkContext } from './nodes/wikilink-context'
import { CalcPlugin } from './plugins/calc-plugin'
import { EditorBridgePlugin } from './plugins/editor-bridge'
import { EmojiPlugin } from './plugins/emoji-plugin'
import { NOTE_TRANSFORMERS } from './plugins/markdown-transformers'
import { PlaceholderPlugin } from './plugins/placeholder-plugin'
import { SelectionGuardPlugin } from './plugins/selection-guard'
import { ShortcutsPlugin } from './plugins/shortcuts-plugin'
import { SlashPlugin } from './plugins/slash-plugin'
import { WikilinkPlugin } from './plugins/wikilink-plugin'
import { EditorToolbar } from './toolbar'

export interface NoteEditorProps {
  /** Only read on mount — the editor owns the document afterwards (the autosave hook syncs). */
  initialContent: DocNode
  editable: boolean
  autofocus: boolean
  bridge: EditorBridge
  refs: Map<number, NoteRef>
  onReady: (handle: NoteEditorHandle | null) => void
  onChange: () => void
  /** ⌘S */
  onSave: () => void
  /** ↑ at the very start of the body moves to the title. */
  onExitTop?: () => void
  toolbarExtra?: ReactNode
}

// Typing a URL or an email address turns it into a link, as the old editor did.
const AUTOLINK_MATCHERS = [
  createLinkMatcherWithRegExp(
    /((https?:\/\/(www\.)?)|(www\.))[-\w@:%.+~#=]{1,256}\.[a-z]{2,6}\b([-\w@:%+.~#?&/=]*)/i,
    (text) => (text.startsWith('http') ? text : `https://${text}`)
  ),
  createLinkMatcherWithRegExp(
    /(\.[a-z]{2,6}\/)?[-\w.+]+@[-\w]+(\.[-\w]{2,})+/i,
    (text) => `mailto:${text}`
  )
]

function CodeHighlightPlugin() {
  const [editor] = useLexicalComposerContext()
  useEffect(() => registerCodeHighlighting(editor), [editor])
  return null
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
  useEffect(() => {
    bridgeRef.current = bridge
  })
  const [findOpen, setFindOpen] = useState(false)
  const [linkRequest, setLinkRequest] = useState(0)

  // Notes written by the old editor store emoji by name; the character comes from a dataset that
  // is fetched on demand. Waiting for it keeps the first paint from showing `:shortcodes:`.
  const [emojiReady, setEmojiReady] = useState(
    () => isEmojiLoaded() || !hasEmojiNodes(initialContent)
  )
  useEffect(() => {
    if (!emojiReady) void loadEmoji().then(() => setEmojiReady(true))
  }, [emojiReady])

  // Built once: the component is keyed by note id, so a different note gets a fresh composer.
  // Only `emojiReady` may rebuild it — the content is read once, when it can be read in full.
  // biome-ignore lint/correctness/useExhaustiveDependencies: mount-only by design
  const initialConfig = useMemo(
    () => ({
      namespace: 'note-editor',
      nodes: NOTE_NODES,
      theme: NOTE_THEME,
      editable,
      onError: (error: Error) => {
        console.error('[note editor]', error)
      },
      editorState: () => {
        const root = $getRoot()
        root.clear()
        root.append(...$pmToLexical(initialContent))
      }
    }),
    [emojiReady]
  )

  const wikilinks = useMemo(
    () => ({
      refs,
      open: (noteId: number, newTab: boolean) => bridgeRef.current.openNote(noteId, newTab)
    }),
    [refs]
  )

  if (!emojiReady) return <div className="lexical-editor" role="status" aria-busy />

  return (
    <LexicalComposer initialConfig={initialConfig}>
      <div className="lexical-editor">
        {editable && <EditorToolbar onFind={() => setFindOpen(true)} extra={toolbarExtra} />}
        {findOpen && <FindBar onClose={() => setFindOpen(false)} />}
        {editable && <SelectionMenu linkRequest={linkRequest} />}

        <WikilinkContext.Provider value={wikilinks}>
          <RichTextPlugin
            ErrorBoundary={LexicalErrorBoundary}
            contentEditable={
              <ContentEditable
                className="editor-input"
                ariaLabel="Note body"
                ariaMultiline
                role="textbox"
                spellCheck
              />
            }
          />
        </WikilinkContext.Provider>

        <HistoryPlugin />
        <ListPlugin />
        <CheckListPlugin />
        <LinkPlugin />
        <ClickableLinkPlugin newTab />
        <AutoLinkPlugin matchers={AUTOLINK_MATCHERS} />
        <TablePlugin />
        <HorizontalRulePlugin />
        <MarkdownShortcutPlugin transformers={NOTE_TRANSFORMERS} />
        <CodeHighlightPlugin />
        <PlaceholderPlugin />
        <CalcPlugin />
        <SelectionGuardPlugin />
        <SlashPlugin />
        <EmojiPlugin />
        <WikilinkPlugin bridge={bridgeRef} />
        <ShortcutsPlugin
          onSave={onSave}
          onFind={() => setFindOpen(true)}
          onLink={() => setLinkRequest((n) => n + 1)}
          onExitTop={onExitTop}
        />
        <EditorBridgePlugin editable={editable} onReady={onReady} onChange={onChange} />
        {autofocus && <AutoFocusPlugin />}
      </div>
    </LexicalComposer>
  )
}
