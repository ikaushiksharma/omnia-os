'use client'

import { Button } from '@repo/ui/components/button'
import { Input } from '@repo/ui/components/input'
import { cn } from '@repo/ui/lib/utils'
import type { Editor } from '@tiptap/core'
import { useEditorState } from '@tiptap/react'
import { CaseSensitive, ChevronDown, ChevronUp, Replace, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { searchKey } from './extensions/search-replace'

export function FindBar({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const [query, setQuery] = useState('')
  const [replacement, setReplacement] = useState('')
  const [caseSensitive, setCaseSensitive] = useState(false)
  const [showReplace, setShowReplace] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      const s = e ? searchKey.getState(e.state) : undefined
      return { count: s?.matches.length ?? 0, current: s?.current ?? 0 }
    }
  })

  useEffect(() => {
    // Seed with the selected text, like most editors.
    const { from, to } = editor.state.selection
    const selected = editor.state.doc.textBetween(from, to, ' ').slice(0, 100)
    if (selected) setQuery(selected)
    inputRef.current?.focus()
    inputRef.current?.select()
    return () => {
      editor.commands.clearSearch()
    }
  }, [editor])

  useEffect(() => {
    editor.commands.setSearch(query, caseSensitive)
  }, [editor, query, caseSensitive])

  const close = () => {
    onClose()
    editor.commands.focus()
  }

  return (
    <search
      className="sticky top-[3.25rem] z-10 mb-3 grid gap-2 rounded-xl border border-glass-border bg-background/90 p-2 shadow-md backdrop-blur-md"
      onKeyDown={(e) => {
        if (e.key === 'Escape') close()
      }}
    >
      <div className="flex items-center gap-1.5">
        <Input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              if (e.shiftKey) editor.commands.previousMatch()
              else editor.commands.nextMatch()
            }
          }}
          placeholder="Find in note"
          aria-label="Find in note"
          className="h-9 flex-1"
        />
        <span
          className="w-14 shrink-0 text-center text-xs text-muted-foreground tabular-nums"
          aria-live="polite"
        >
          {query ? (state.count ? `${state.current + 1}/${state.count}` : 'None') : ''}
        </span>
        <Button
          size="icon"
          variant="ghost"
          className="size-9"
          aria-label="Previous match"
          onClick={() => editor.commands.previousMatch()}
          disabled={!state.count}
        >
          <ChevronUp />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className="size-9"
          aria-label="Next match"
          onClick={() => editor.commands.nextMatch()}
          disabled={!state.count}
        >
          <ChevronDown />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className={cn('size-9', caseSensitive && 'bg-primary/15 text-primary')}
          aria-label="Match case"
          aria-pressed={caseSensitive}
          onClick={() => setCaseSensitive((v) => !v)}
        >
          <CaseSensitive />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className={cn('size-9', showReplace && 'bg-primary/15 text-primary')}
          aria-label="Replace"
          aria-pressed={showReplace}
          onClick={() => setShowReplace((v) => !v)}
        >
          <Replace />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className="size-9"
          aria-label="Close find"
          onClick={close}
        >
          <X />
        </Button>
      </div>
      {showReplace && (
        <div className="flex items-center gap-1.5">
          <Input
            value={replacement}
            onChange={(e) => setReplacement(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                editor.commands.replaceMatch(replacement)
              }
            }}
            placeholder="Replace with"
            aria-label="Replace with"
            className="h-9 flex-1"
          />
          <Button
            size="sm"
            variant="outline"
            onClick={() => editor.commands.replaceMatch(replacement)}
            disabled={!state.count}
          >
            Replace
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => editor.commands.replaceAllMatches(replacement)}
            disabled={!state.count}
          >
            All
          </Button>
        </div>
      )}
    </search>
  )
}
