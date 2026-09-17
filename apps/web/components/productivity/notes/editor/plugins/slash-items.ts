import { $createCodeNode } from '@lexical/code'
import {
  INSERT_CHECK_LIST_COMMAND,
  INSERT_ORDERED_LIST_COMMAND,
  INSERT_UNORDERED_LIST_COMMAND
} from '@lexical/list'
import { INSERT_HORIZONTAL_RULE_COMMAND } from '@lexical/react/LexicalHorizontalRuleNode'
import { $createHeadingNode, $createQuoteNode, type HeadingTagType } from '@lexical/rich-text'
import { $setBlocksType } from '@lexical/selection'
import { INSERT_TABLE_COMMAND } from '@lexical/table'
import { fuzzyFilter } from '@repo/core'
import {
  $createParagraphNode,
  $getSelection,
  $isRangeSelection,
  type ElementNode,
  type LexicalEditor
} from 'lexical'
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
import { $createCalcBlockNode } from '../nodes/calc-node'

export interface SlashItem {
  id: string
  title: string
  hint: string
  icon: LucideIcon
  keywords: string[]
  run: (editor: LexicalEditor) => void
}

/** Turns the blocks under the caret into `create()`'s node type. */
const setBlock = (editor: LexicalEditor, create: () => ElementNode) =>
  editor.update(() => {
    const selection = $getSelection()
    if ($isRangeSelection(selection)) $setBlocksType(selection, create)
  })

const heading = (tag: HeadingTagType) => (editor: LexicalEditor) =>
  setBlock(editor, () => $createHeadingNode(tag))

const insertText = (editor: LexicalEditor, text: string) =>
  editor.update(() => {
    const selection = $getSelection()
    if ($isRangeSelection(selection)) selection.insertText(text)
  })

export const todayLabel = (): string =>
  new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })

export const SLASH_ITEMS: SlashItem[] = [
  {
    id: 'text',
    title: 'Text',
    hint: 'Plain paragraph',
    icon: Text,
    keywords: ['paragraph', 'p'],
    run: (e) => setBlock(e, $createParagraphNode)
  },
  {
    id: 'h1',
    title: 'Heading 1',
    hint: 'Large section title',
    icon: Heading1,
    keywords: ['title', 'h1', '#'],
    run: heading('h1')
  },
  {
    id: 'h2',
    title: 'Heading 2',
    hint: 'Medium section title',
    icon: Heading2,
    keywords: ['subtitle', 'h2', '##'],
    run: heading('h2')
  },
  {
    id: 'h3',
    title: 'Heading 3',
    hint: 'Small section title',
    icon: Heading3,
    keywords: ['h3', '###'],
    run: heading('h3')
  },
  {
    id: 'bullets',
    title: 'Bulleted list',
    hint: 'Simple list',
    icon: List,
    keywords: ['ul', 'unordered', '-'],
    run: (e) => e.dispatchCommand(INSERT_UNORDERED_LIST_COMMAND, undefined)
  },
  {
    id: 'numbers',
    title: 'Numbered list',
    hint: 'Ordered steps',
    icon: ListOrdered,
    keywords: ['ol', 'ordered', '1.'],
    run: (e) => e.dispatchCommand(INSERT_ORDERED_LIST_COMMAND, undefined)
  },
  {
    id: 'todo',
    title: 'To-do list',
    hint: 'Checkboxes',
    icon: CheckSquare,
    keywords: ['task', 'checkbox', '[]'],
    run: (e) => e.dispatchCommand(INSERT_CHECK_LIST_COMMAND, undefined)
  },
  {
    id: 'quote',
    title: 'Quote',
    hint: 'Call out a passage',
    icon: Quote,
    keywords: ['blockquote', '>'],
    run: (e) => setBlock(e, $createQuoteNode)
  },
  {
    id: 'code',
    title: 'Code block',
    hint: 'Syntax-highlighted code',
    icon: Code2,
    keywords: ['snippet', '```'],
    run: (e) => setBlock(e, () => $createCodeNode())
  },
  {
    id: 'calc',
    title: 'Calculation',
    hint: 'Live maths, units and variables',
    icon: Calculator,
    keywords: ['math', 'calc', 'sum', 'numbers'],
    run: (e) => setBlock(e, () => $createCalcBlockNode())
  },
  {
    id: 'table',
    title: 'Table',
    hint: '3 × 3 grid',
    icon: Table,
    keywords: ['grid', 'rows'],
    run: (e) =>
      e.dispatchCommand(INSERT_TABLE_COMMAND, {
        columns: '3',
        rows: '3',
        includeHeaders: { rows: true, columns: false }
      })
  },
  {
    id: 'divider',
    title: 'Divider',
    hint: 'Horizontal rule',
    icon: Minus,
    keywords: ['hr', 'separator', '---'],
    run: (e) => e.dispatchCommand(INSERT_HORIZONTAL_RULE_COMMAND, undefined)
  },
  {
    id: 'date',
    title: "Today's date",
    hint: 'Insert the date',
    icon: CalendarDays,
    keywords: ['today', 'now', 'date'],
    run: (e) => insertText(e, todayLabel())
  },
  {
    id: 'link',
    title: 'Link to note',
    hint: 'Type [[ anywhere',
    icon: Link2,
    keywords: ['wikilink', 'reference', '[['],
    run: (e) => insertText(e, '[[')
  },
  {
    id: 'emoji',
    title: 'Emoji',
    hint: 'Type : anywhere',
    icon: Smile,
    keywords: ['emoji', 'smile', ':'],
    run: (e) => insertText(e, ':')
  }
]

export function filterSlashItems(query: string): SlashItem[] {
  return fuzzyFilter(SLASH_ITEMS, query, (i) => `${i.title} ${i.keywords.join(' ')}`, 20)
}
