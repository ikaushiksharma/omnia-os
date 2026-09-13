import { fuzzyFilter } from '@repo/core'
import type { Extensions } from '@tiptap/core'
import { CodeBlockLowlight } from '@tiptap/extension-code-block-lowlight'
import { Emoji, type EmojiItem, gitHubEmojis } from '@tiptap/extension-emoji'
import { Highlight } from '@tiptap/extension-highlight'
import { Placeholder } from '@tiptap/extension-placeholder'
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table'
import { TaskItem } from '@tiptap/extension-task-item'
import { TaskList } from '@tiptap/extension-task-list'
import { TextAlign } from '@tiptap/extension-text-align'
import { Markdown } from '@tiptap/markdown'
import { StarterKit } from '@tiptap/starter-kit'
import { common, createLowlight } from 'lowlight'
import type { MutableRefObject } from 'react'
import { EmojiMenu, SlashMenu, WikilinkMenu } from '../suggestion/menus'
import { floatingSuggestion } from '../suggestion/suggestion-popup'
import { CalcBlock } from './calc-block'
import { SearchReplace } from './search-replace'
import { SelectionGuard } from './selection-guard'
import { SlashCommand, type SlashItem } from './slash-command'
import { Wikilink, type WikilinkItem } from './wikilink'

/** Callbacks the editor needs from the page. Held in a ref so extensions are built once. */
export interface EditorBridge {
  searchNotes(query: string): Promise<WikilinkItem[]>
  createNote(title: string): Promise<{ noteId: number; label: string } | null>
  openNote(noteId: number, newTab: boolean): void
}

// `common` (~35 languages) rather than `all` (~190) keeps the editor bundle reasonable.
const lowlight = createLowlight(common)

function emojiItems(query: string): EmojiItem[] {
  const q = query.toLowerCase()
  if (!q) return gitHubEmojis.filter((e) => e.emoji).slice(0, 8)
  return fuzzyFilter(
    gitHubEmojis.filter((e) => e.emoji),
    q,
    (e) => [...e.shortcodes, ...(e.tags ?? []), e.name].join(' '),
    8
  )
}

export function buildExtensions(bridge: MutableRefObject<EditorBridge>): Extensions {
  return [
    StarterKit.configure({
      // Replaced by the highlighted variant below.
      codeBlock: false,
      heading: { levels: [1, 2, 3, 4] },
      link: {
        openOnClick: false,
        autolink: true,
        defaultProtocol: 'https',
        HTMLAttributes: { rel: 'noopener noreferrer nofollow', target: '_blank' }
      }
    }),
    Placeholder.configure({
      showOnlyCurrent: true,
      placeholder: ({ node }) =>
        node.type.name === 'heading'
          ? `Heading ${node.attrs.level}`
          : 'Type / for blocks, [[ to link a note, : for emoji'
    }),
    Highlight,
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    Table.configure({ resizable: false }),
    TableRow,
    TableHeader,
    TableCell,
    TaskList,
    TaskItem.configure({ nested: true }),
    CodeBlockLowlight.configure({ lowlight, defaultLanguage: null }),
    Markdown,
    CalcBlock,
    SearchReplace,
    SelectionGuard,
    Emoji.configure({
      emojis: gitHubEmojis,
      enableEmoticons: true,
      suggestion: {
        items: ({ query }) => emojiItems(query),
        render: floatingSuggestion<
          EmojiItem,
          { items: EmojiItem[]; command: (i: EmojiItem) => void; query: string }
        >(EmojiMenu, (p) => ({
          items: p.items,
          command: (i) => p.command({ name: i.name }),
          query: p.query
        }))
      }
    }),
    Wikilink.configure({
      onOpen: (noteId, newTab) => bridge.current.openNote(noteId, newTab),
      suggestion: {
        items: ({ query }) => bridge.current.searchNotes(query),
        command: ({ editor, range, props }) => {
          const insert = (noteId: number, label: string) =>
            editor
              .chain()
              .focus()
              .insertContentAt(range, [
                { type: 'wikilink', attrs: { noteId, label } },
                { type: 'text', text: ' ' }
              ])
              .run()
          if (props.kind === 'note') return void insert(props.noteId, props.label)
          void bridge.current.createNote(props.label).then((created) => {
            if (created) insert(created.noteId, created.label)
          })
        },
        render: floatingSuggestion<
          WikilinkItem,
          { items: WikilinkItem[]; command: (i: WikilinkItem) => void; query: string }
        >(WikilinkMenu, (p) => ({ items: p.items, command: p.command, query: p.query }))
      }
    }),
    SlashCommand.configure({
      suggestion: {
        render: floatingSuggestion<
          SlashItem,
          { items: SlashItem[]; command: (i: SlashItem) => void; query: string }
        >(SlashMenu, (p) => ({ items: p.items, command: p.command, query: p.query }))
      }
    })
  ]
}
