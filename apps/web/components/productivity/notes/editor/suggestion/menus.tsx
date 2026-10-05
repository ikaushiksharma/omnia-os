'use client'

import { FilePlus2, FileText } from 'lucide-react'
import type { WikilinkItem } from '../bridge'
import type { EmojiEntry } from '../doc'
import type { SlashItem } from '../plugins/slash-items'
import { SuggestionList } from './suggestion-list'

interface MenuProps<I> {
  items: I[]
  active: number
  onActivate: (index: number) => void
  onSelect: (index: number) => void
}

export function WikilinkMenu({
  query,
  loading,
  ...props
}: MenuProps<WikilinkItem> & { query: string; loading?: boolean }) {
  return (
    <SuggestionList<WikilinkItem>
      {...props}
      label="Link to a note"
      loading={loading}
      getKey={(i) => (i.kind === 'note' ? `n${i.noteId}` : `c${i.label}`)}
      empty={query ? 'No notes match' : 'Type to search your notes'}
      renderItem={(item) =>
        item.kind === 'note' ? (
          <>
            <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <span className="grid min-w-0">
              <span className="truncate">{item.label}</span>
              {item.excerpt && (
                <span className="truncate text-xs text-muted-foreground">{item.excerpt}</span>
              )}
            </span>
          </>
        ) : (
          <>
            <FilePlus2 className="size-4 shrink-0 text-primary" aria-hidden />
            <span className="truncate">
              Create note <span className="font-medium">"{item.label}"</span>
            </span>
          </>
        )
      }
    />
  )
}

export function SlashMenu(props: MenuProps<SlashItem>) {
  return (
    <SuggestionList<SlashItem>
      {...props}
      label="Insert block"
      getKey={(i) => i.id}
      empty="No blocks match"
      renderItem={(item) => (
        <>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md border bg-surface-sunken text-muted-foreground">
            <item.icon className="size-4" aria-hidden />
          </span>
          <span className="grid min-w-0">
            <span className="truncate font-medium">{item.title}</span>
            <span className="truncate text-xs text-muted-foreground">{item.hint}</span>
          </span>
        </>
      )}
    />
  )
}

export function EmojiMenu(props: MenuProps<EmojiEntry>) {
  return (
    <SuggestionList<EmojiEntry>
      {...props}
      label="Insert emoji"
      getKey={(i) => i.emoji}
      empty="No emoji match"
      renderItem={(item) => (
        <>
          <span className="w-6 text-center text-lg" aria-hidden>
            {item.emoji}
          </span>
          <span className="truncate text-muted-foreground">:{item.name}:</span>
        </>
      )}
    />
  )
}
