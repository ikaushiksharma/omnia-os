'use client'

import { autoUpdate, computePosition, flip, offset, shift } from '@floating-ui/dom'
import { $isCodeNode } from '@lexical/code'
import { $isLinkNode, TOGGLE_LINK_COMMAND } from '@lexical/link'
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext'
import { $findMatchingParent, mergeRegister } from '@lexical/utils'
import { Button } from '@repo/ui/components/button'
import { Input } from '@repo/ui/components/input'
import {
  $getSelection,
  $isRangeSelection,
  COMMAND_PRIORITY_LOW,
  FORMAT_TEXT_COMMAND,
  SELECTION_CHANGE_COMMAND
} from 'lexical'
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
import { $isCalcBlockNode } from './nodes/calc-node'
import { useToolbarState } from './plugins/use-toolbar-state'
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
  linkRequest
}: {
  /** Bumped by ⌘K to open the link field. */
  linkRequest: number
}) {
  const [editor] = useLexicalComposerContext()
  const s = useToolbarState()
  const [open, setOpen] = useState(false)
  const [linkMode, setLinkMode] = useState(false)
  const [url, setUrl] = useState('')
  const menuRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const onToolbarKey = useRovingToolbar()

  // ── Visibility ────────────────────────────────────────────────────────────
  useEffect(() => {
    const sync = () =>
      setOpen(
        editor.getEditorState().read(() => {
          if (!editor.isEditable()) return false
          const selection = $getSelection()
          if (!$isRangeSelection(selection) || selection.isCollapsed()) return false
          const block = $findMatchingParent(
            selection.anchor.getNode(),
            (node) => $isCodeNode(node) || $isCalcBlockNode(node)
          )
          return block === null
        })
      )
    sync()
    return mergeRegister(
      editor.registerUpdateListener(sync),
      editor.registerEditableListener(sync),
      editor.registerCommand(
        SELECTION_CHANGE_COMMAND,
        () => {
          sync()
          return false
        },
        COMMAND_PRIORITY_LOW
      )
    )
  }, [editor])

  // ── Position ──────────────────────────────────────────────────────────────
  const visible = open || linkMode
  useEffect(() => {
    const element = menuRef.current
    if (!visible || !element) return
    const reference = {
      getBoundingClientRect: () => {
        const selection = window.getSelection()
        const range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null
        return range?.getBoundingClientRect() ?? new DOMRect()
      }
    }
    const place = () => {
      void computePosition(reference, element, {
        placement: 'top',
        strategy: 'fixed',
        middleware: [offset(8), flip({ padding: 8 }), shift({ padding: 8 })]
      }).then(({ x, y }) => {
        element.style.left = `${x}px`
        element.style.top = `${y}px`
      })
    }
    place()
    return autoUpdate(reference as unknown as Element, element, place)
  }, [visible])

  const openLink = useCallback(() => {
    setUrl(
      editor.getEditorState().read(() => {
        const selection = $getSelection()
        if (!$isRangeSelection(selection)) return ''
        const link = $findMatchingParent(selection.anchor.getNode(), $isLinkNode)
        return $isLinkNode(link) ? link.getURL() : ''
      })
    )
    setLinkMode(true)
    requestAnimationFrame(() => inputRef.current?.focus())
  }, [editor])

  // ⌘K requests arrive as an incrementing counter; handle each one exactly once.
  const handledRequest = useRef(0)
  useEffect(() => {
    if (linkRequest <= handledRequest.current) return
    handledRequest.current = linkRequest
    openLink()
  }, [linkRequest, openLink])

  const applyLink = () => {
    const href = normalizeUrl(url)
    editor.dispatchCommand(TOGGLE_LINK_COMMAND, href || null)
    setLinkMode(false)
    editor.focus()
  }

  const format = (type: 'bold' | 'italic' | 'underline' | 'strikethrough' | 'code' | 'highlight') =>
    editor.dispatchCommand(FORMAT_TEXT_COMMAND, type)

  if (!visible) return null

  return (
    <div
      ref={menuRef}
      className="fixed z-50 rounded-xl border border-glass-border bg-popover bg-[linear-gradient(rgba(0,0,0,0.06),rgba(0,0,0,0.06))] p-1 shadow-xl backdrop-blur-md dark:bg-[linear-gradient(rgba(0,0,0,0.5),rgba(0,0,0,0.5))]"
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
                editor.focus()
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
                editor.dispatchCommand(TOGGLE_LINK_COMMAND, null)
                setLinkMode(false)
                editor.focus()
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
            onClick={() => format('bold')}
          >
            <Bold />
          </ToolbarButton>
          <ToolbarButton
            label="Italic"
            shortcut="⌘I"
            active={s.italic}
            onClick={() => format('italic')}
          >
            <Italic />
          </ToolbarButton>
          <ToolbarButton
            label="Underline"
            shortcut="⌘U"
            active={s.underline}
            onClick={() => format('underline')}
          >
            <Underline />
          </ToolbarButton>
          <ToolbarButton
            label="Strikethrough"
            shortcut="⌘⇧S"
            active={s.strike}
            onClick={() => format('strikethrough')}
          >
            <Strikethrough />
          </ToolbarButton>
          <ToolbarButton
            label="Inline code"
            shortcut="⌘E"
            active={s.code}
            onClick={() => format('code')}
          >
            <Code />
          </ToolbarButton>
          <ToolbarButton
            label="Highlight"
            shortcut="⌘⇧H"
            active={s.highlight}
            onClick={() => format('highlight')}
          >
            <Highlighter />
          </ToolbarButton>
          <ToolbarButton label="Link" shortcut="⌘K" active={s.link} onClick={openLink}>
            <Link2 />
          </ToolbarButton>
        </div>
      )}
    </div>
  )
}
