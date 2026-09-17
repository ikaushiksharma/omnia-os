'use client'

import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext'
import { Button } from '@repo/ui/components/button'
import { Input } from '@repo/ui/components/input'
import { cn } from '@repo/ui/lib/utils'
import { CaseSensitive, ChevronDown, ChevronUp, Replace, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useFindReplace } from './plugins/find-replace'

export function FindBar({ onClose }: { onClose: () => void }) {
  const [editor] = useLexicalComposerContext()
  const find = useFindReplace()
  const [replacement, setReplacement] = useState('')
  const [showReplace, setShowReplace] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // Seed with the selected text, like most editors.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once, on open
  useEffect(() => {
    find.seedFromSelection()
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [])

  const close = () => {
    onClose()
    editor.focus()
  }

  return (
    <>
      {find.overlay}
      <search
        className="sticky top-[3.25rem] z-10 mb-3 grid gap-2 rounded-xl border border-glass-border bg-background/90 p-2 shadow-md backdrop-blur-md"
        onKeyDown={(e) => {
          if (e.key === 'Escape') close()
        }}
      >
        <div className="flex items-center gap-1.5">
          <Input
            ref={inputRef}
            value={find.query}
            onChange={(e) => find.setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                if (e.shiftKey) find.previous()
                else find.next()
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
            {find.query ? (find.count ? `${find.position}/${find.count}` : 'None') : ''}
          </span>
          <Button
            size="icon"
            variant="ghost"
            className="size-9"
            aria-label="Previous match"
            onClick={find.previous}
            disabled={!find.count}
          >
            <ChevronUp />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="size-9"
            aria-label="Next match"
            onClick={find.next}
            disabled={!find.count}
          >
            <ChevronDown />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className={cn('size-9', find.caseSensitive && 'bg-primary/15 text-primary')}
            aria-label="Match case"
            aria-pressed={find.caseSensitive}
            onClick={() => find.setCaseSensitive(!find.caseSensitive)}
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
                  find.replace(replacement)
                }
              }}
              placeholder="Replace with"
              aria-label="Replace with"
              className="h-9 flex-1"
            />
            <Button
              size="sm"
              variant="outline"
              onClick={() => find.replace(replacement)}
              disabled={!find.count}
            >
              Replace
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => find.replaceAll(replacement)}
              disabled={!find.count}
            >
              All
            </Button>
          </div>
        )}
      </search>
    </>
  )
}
