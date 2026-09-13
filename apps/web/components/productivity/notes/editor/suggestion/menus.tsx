'use client'

import type { EmojiItem } from '@tiptap/extension-emoji'
import { FilePlus2, FileText } from 'lucide-react'
import type { SlashItem } from '../extensions/slash-command'
import type { WikilinkItem } from '../extensions/wikilink'
import { SuggestionList, type SuggestionListHandle } from './suggestion-list'

interface MenuProps<I> {
  items: I[]
  command: (item: I) => void
  query: string
  /** React 19 passes refs as props; TipTap's ReactRenderer supplies one. */
  ref?: React.Ref<SuggestionListHandle>
}

export function WikilinkMenu({ items, command, query, ref }: MenuProps<WikilinkItem>) {
  return (
    <SuggestionList<WikilinkItem>
      ref={ref}
      label="Link to a note"
      items={items}
      command={command}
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
              Create note <span className="font-medium">“{item.label}”</span>
            </span>
          </>
        )
      }
    />
  )
}

export function SlashMenu({ items, command, ref }: MenuProps<SlashItem>) {
  return (
    <SuggestionList<SlashItem>
      ref={ref}
      label="Insert block"
      items={items}
      command={command}
      getKey={(i) => i.id}
      empty="No blocks match"
      renderItem={(item) => (
        <>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-glass-border bg-white/5">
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

export function EmojiMenu({ items, command, ref }: MenuProps<EmojiItem>) {
  return (
    <SuggestionList<EmojiItem>
      ref={ref}
      label="Insert emoji"
      items={items}
      command={command}
      getKey={(i) => i.name}
      empty="No emoji match"
      renderItem={(item) => (
        <>
          <span className="w-6 text-center text-lg" aria-hidden>
            {item.emoji}
          </span>
          <span className="truncate text-muted-foreground">
            :{item.shortcodes[0] ?? item.name}:
          </span>
        </>
      )}
    />
  )
}
