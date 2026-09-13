'use client'

import { Button } from '@repo/ui/components/button'
import { Input } from '@repo/ui/components/input'
import type { Editor } from '@tiptap/core'
import { useEditorState } from '@tiptap/react'
import { BubbleMenu } from '@tiptap/react/menus'
import {
  Bold,
  Code,
  Highlighter,
  Italic,
  Link2,
  Strikethrough,
  Underline,
  Unlink
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ToolbarButton } from './toolbar-button'
import { useRovingToolbar } from './use-roving-toolbar'

function normalizeUrl(raw: string): string {
  const url = raw.trim()
  if (!url) return ''
  if (/^(https?:|mailto:|tel:|\/)/i.test(url)) return url
  return `https://${url}`
}

/**
 * Formatting for the current selection. Replaces most of the old always-on toolbar, so the
 * page stays calm and phones don't get four rows of tiny buttons.
 */
export function SelectionMenu({
  editor,
  linkRequest
}: {
  editor: Editor
  /** Bumped by ⌘K to open the link field. */
  linkRequest: number
}) {
  const [linkMode, setLinkMode] = useState(false)
  const [url, setUrl] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const onToolbarKey = useRovingToolbar()
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e?.isActive('bold') ?? false,
      italic: e?.isActive('italic') ?? false,
      underline: e?.isActive('underline') ?? false,
      strike: e?.isActive('strike') ?? false,
      code: e?.isActive('code') ?? false,
      highlight: e?.isActive('highlight') ?? false,
      link: e?.isActive('link') ?? false
    })
  })

  const openLink = useCallback(() => {
    setUrl((editor.getAttributes('link').href as string | undefined) ?? '')
    setLinkMode(true)
    requestAnimationFrame(() => inputRef.current?.focus())
  }, [editor])

  // ⌘K requests arrive as an incrementing counter; handle each one exactly once.
  const handledRequest = useRef(0)
  useEffect(() => {
    if (linkRequest <= handledRequest.current) return
    handledRequest.current = linkRequest
    if (editor.state.selection.empty) editor.chain().extendMarkRange('link').run()
    openLink()
  }, [linkRequest, editor, openLink])

  const applyLink = () => {
    const href = normalizeUrl(url)
    const chain = editor.chain().focus().extendMarkRange('link')
    if (href) chain.setLink({ href }).run()
    else chain.unsetLink().run()
    setLinkMode(false)
  }

  return (
    <BubbleMenu
      editor={editor}
      options={{ placement: 'top', offset: 8 }}
      shouldShow={({ editor: e, state, from, to }) => {
        if (!e.isEditable || (from === to && !linkMode)) return false
        const parent = state.selection.$from.parent
        if (parent.type.spec.code) return false
        return !e.isActive('wikilink') && !e.isActive('image')
      }}
      className="rounded-xl border border-glass-border bg-popover bg-[linear-gradient(rgba(0,0,0,0.06),rgba(0,0,0,0.06))] p-1 shadow-xl backdrop-blur-md dark:bg-[linear-gradient(rgba(0,0,0,0.5),rgba(0,0,0,0.5))]"
    >
      {linkMode ? (
        <form
          className="flex items-center gap-1"
          onSubmit={(e) => {
            e.preventDefault()
            applyLink()
          }}
        >
          <Input
            ref={inputRef}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault()
                setLinkMode(false)
                editor.commands.focus()
              }
            }}
            placeholder="Paste or type a link"
            aria-label="Link address"
            className="h-8 w-56"
          />
          <Button type="submit" size="sm" className="h-8">
            Apply
          </Button>
          {s.link && (
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-8"
              aria-label="Remove link"
              onClick={() => {
                editor.chain().focus().extendMarkRange('link').unsetLink().run()
                setLinkMode(false)
              }}
            >
              <Unlink />
            </Button>
          )}
        </form>
      ) : (
        <div
          role="toolbar"
          aria-label="Format selection"
          className="flex items-center gap-0.5"
          onKeyDown={onToolbarKey}
        >
          <ToolbarButton
            first
            label="Bold"
            shortcut="⌘B"
            active={s.bold}
            onClick={() => editor.chain().focus().toggleBold().run()}
          >
            <Bold />
          </ToolbarButton>
          <ToolbarButton
            label="Italic"
            shortcut="⌘I"
            active={s.italic}
            onClick={() => editor.chain().focus().toggleItalic().run()}
          >
            <Italic />
          </ToolbarButton>
          <ToolbarButton
            label="Underline"
            shortcut="⌘U"
            active={s.underline}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
          >
            <Underline />
          </ToolbarButton>
          <ToolbarButton
            label="Strikethrough"
            shortcut="⌘⇧S"
            active={s.strike}
            onClick={() => editor.chain().focus().toggleStrike().run()}
          >
            <Strikethrough />
          </ToolbarButton>
          <ToolbarButton
            label="Inline code"
            shortcut="⌘E"
            active={s.code}
            onClick={() => editor.chain().focus().toggleCode().run()}
          >
            <Code />
          </ToolbarButton>
          <ToolbarButton
            label="Highlight"
            shortcut="⌘⇧H"
            active={s.highlight}
            onClick={() => editor.chain().focus().toggleHighlight().run()}
          >
            <Highlighter />
          </ToolbarButton>
          <ToolbarButton label="Link" shortcut="⌘K" active={s.link} onClick={openLink}>
            <Link2 />
          </ToolbarButton>
        </div>
      )}
    </BubbleMenu>
  )
}
