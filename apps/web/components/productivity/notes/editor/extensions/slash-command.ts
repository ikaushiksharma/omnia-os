import { fuzzyFilter } from '@repo/core'
import { type Editor, Extension, type Range } from '@tiptap/core'
import { PluginKey } from '@tiptap/pm/state'
import Suggestion, { type SuggestionOptions } from '@tiptap/suggestion'
import {
  Calculator,
  CalendarDays,
  CheckSquare,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  Link2,
  List,
  ListOrdered,
  type LucideIcon,
  Minus,
  Quote,
  Smile,
  Table,
  Text
} from 'lucide-react'

export interface SlashItem {
  id: string
  title: string
  hint: string
  icon: LucideIcon
  keywords: string[]
  run: (editor: Editor, range: Range) => void
}

const chainAt = (editor: Editor, range: Range) => editor.chain().focus().deleteRange(range)

export const SLASH_ITEMS: SlashItem[] = [
  {
    id: 'text',
    title: 'Text',
    hint: 'Plain paragraph',
    icon: Text,
    keywords: ['paragraph', 'p'],
    run: (e, r) => chainAt(e, r).setParagraph().run()
  },
  {
    id: 'h1',
    title: 'Heading 1',
    hint: 'Large section title',
    icon: Heading1,
    keywords: ['title', 'h1', '#'],
    run: (e, r) => chainAt(e, r).setHeading({ level: 1 }).run()
  },
  {
    id: 'h2',
    title: 'Heading 2',
    hint: 'Medium section title',
    icon: Heading2,
    keywords: ['subtitle', 'h2', '##'],
    run: (e, r) => chainAt(e, r).setHeading({ level: 2 }).run()
  },
  {
    id: 'h3',
    title: 'Heading 3',
    hint: 'Small section title',
    icon: Heading3,
    keywords: ['h3', '###'],
    run: (e, r) => chainAt(e, r).setHeading({ level: 3 }).run()
  },
  {
    id: 'bullets',
    title: 'Bulleted list',
    hint: 'Simple list',
    icon: List,
    keywords: ['ul', 'unordered', '-'],
    run: (e, r) => chainAt(e, r).toggleBulletList().run()
  },
  {
    id: 'numbers',
    title: 'Numbered list',
    hint: 'Ordered steps',
    icon: ListOrdered,
    keywords: ['ol', 'ordered', '1.'],
    run: (e, r) => chainAt(e, r).toggleOrderedList().run()
  },
  {
    id: 'todo',
    title: 'To-do list',
    hint: 'Checkboxes',
    icon: CheckSquare,
    keywords: ['task', 'checkbox', '[]'],
    run: (e, r) => chainAt(e, r).toggleTaskList().run()
  },
  {
    id: 'quote',
    title: 'Quote',
    hint: 'Call out a passage',
    icon: Quote,
    keywords: ['blockquote', '>'],
    run: (e, r) => chainAt(e, r).toggleBlockquote().run()
  },
  {
    id: 'code',
    title: 'Code block',
    hint: 'Syntax-highlighted code',
    icon: Code2,
    keywords: ['snippet', '```'],
    run: (e, r) => chainAt(e, r).toggleCodeBlock().run()
  },
  {
    id: 'calc',
    title: 'Calculation',
    hint: 'Live maths, units and variables',
    icon: Calculator,
    keywords: ['math', 'calc', 'sum', 'numbers'],
    run: (e, r) => chainAt(e, r).setNode('calcBlock').run()
  },
  {
    id: 'table',
    title: 'Table',
    hint: '3 × 3 grid',
    icon: Table,
    keywords: ['grid', 'rows'],
    run: (e, r) => chainAt(e, r).insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
  },
  {
    id: 'divider',
    title: 'Divider',
    hint: 'Horizontal rule',
    icon: Minus,
    keywords: ['hr', 'separator', '---'],
    run: (e, r) => chainAt(e, r).setHorizontalRule().run()
  },
  {
    id: 'date',
    title: "Today's date",
    hint: 'Insert the date',
    icon: CalendarDays,
    keywords: ['today', 'now', 'date'],
    run: (e, r) =>
      chainAt(e, r)
        .insertContent(
          new Date().toLocaleDateString(undefined, {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          })
        )
        .run()
  },
  {
    id: 'link',
    title: 'Link to note',
    hint: 'Type [[ anywhere',
    icon: Link2,
    keywords: ['wikilink', 'reference', '[['],
    run: (e, r) => chainAt(e, r).insertContent('[[').run()
  },
  {
    id: 'emoji',
    title: 'Emoji',
    hint: 'Type : anywhere',
    icon: Smile,
    keywords: ['emoji', 'smile', ':'],
    run: (e, r) => chainAt(e, r).insertContent(':').run()
  }
]

export function filterSlashItems(query: string): SlashItem[] {
  return fuzzyFilter(SLASH_ITEMS, query, (i) => `${i.title} ${i.keywords.join(' ')}`, 20)
}

export const SlashPluginKey = new PluginKey('slashCommand')

export interface SlashCommandOptions {
  suggestion: Omit<SuggestionOptions<SlashItem>, 'editor'>
}

/** "/" opens the block menu anywhere except inside code, where a slash is just a slash. */
export const SlashCommand = Extension.create<SlashCommandOptions>({
  name: 'slashCommand',

  addOptions() {
    return { suggestion: { char: '/' } }
  },

  addProseMirrorPlugins() {
    return [
      Suggestion<SlashItem>({
        editor: this.editor,
        pluginKey: SlashPluginKey,
        char: '/',
        startOfLine: false,
        allowSpaces: false,
        decorationClass: 'suggestion-query',
        allow: ({ state, range }) => !state.doc.resolve(range.from).parent.type.spec.code,
        items: ({ query }) => filterSlashItems(query),
        command: ({ editor, range, props }) => props.run(editor, range),
        ...this.options.suggestion
      })
    ]
  }
})
