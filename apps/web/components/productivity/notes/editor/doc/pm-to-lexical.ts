import { $createCodeNode } from '@lexical/code'
import { $createLinkNode, type LinkNode } from '@lexical/link'
import { $createListItemNode, $createListNode, type ListType } from '@lexical/list'
import { $createHorizontalRuleNode } from '@lexical/react/LexicalHorizontalRuleNode'
import { $createHeadingNode, $createQuoteNode, type HeadingTagType } from '@lexical/rich-text'
import {
  $createTableCellNode,
  $createTableNode,
  $createTableRowNode,
  TableCellHeaderStates
} from '@lexical/table'
import type { DocNode } from '@repo/core'
import {
  $createLineBreakNode,
  $createParagraphNode,
  $createTextNode,
  type ElementFormatType,
  type ElementNode,
  type LexicalNode,
  type TextFormatType,
  type TextNode
} from 'lexical'
import { $createCalcBlockNode } from '../nodes/calc-node'
import { $createWikilinkNode } from '../nodes/wikilink-node'
import { emojiChar } from './emoji'

/*
 * ProseMirror JSON (the stored note format) → Lexical nodes.
 *
 * Built against the live node API rather than Lexical's serialized JSON, so it doesn't depend
 * on internal serialization details. Run inside `editor.update()`.
 */

const MARK_FORMATS: Record<string, TextFormatType> = {
  bold: 'bold',
  italic: 'italic',
  underline: 'underline',
  strike: 'strikethrough',
  code: 'code',
  highlight: 'highlight',
  superscript: 'superscript',
  subscript: 'subscript'
}

const ALIGNMENTS = new Set(['left', 'center', 'right', 'justify'])

const kids = (node: DocNode): DocNode[] => node.content ?? []

function align(element: ElementNode, node: DocNode): void {
  const value = node.attrs?.textAlign
  if (typeof value === 'string' && ALIGNMENTS.has(value)) {
    element.setFormat(value as ElementFormatType)
  }
}

function $text(node: DocNode): TextNode {
  const text = $createTextNode(node.text ?? '')
  for (const mark of node.marks ?? []) {
    const format = MARK_FORMATS[mark.type]
    if (format) text.toggleFormat(format)
    if (mark.type === 'textStyle' && typeof mark.attrs?.color === 'string') {
      text.setStyle(`color: ${mark.attrs.color}`)
    }
  }
  return text
}

function $inlineOne(node: DocNode): LexicalNode[] {
  switch (node.type) {
    case 'text':
      return node.text ? [$text(node)] : []
    case 'hardBreak':
      return [$createLineBreakNode()]
    case 'wikilink':
      return [$createWikilinkNode(Number(node.attrs?.noteId) || 0, String(node.attrs?.label ?? ''))]
    case 'emoji': {
      const name = String(node.attrs?.name ?? '')
      return [$createTextNode(emojiChar(name) ?? (name ? `:${name}:` : ''))]
    }
    default:
      return kids(node).flatMap($inlineOne)
  }
}

/** Consecutive text carrying the same `link` mark becomes one LinkNode, as Lexical models it. */
function $inline(nodes: DocNode[]): LexicalNode[] {
  const out: LexicalNode[] = []
  let link: LinkNode | null = null
  let href: string | null = null
  for (const node of nodes) {
    const mark = node.marks?.find((m) => m.type === 'link')
    const url = typeof mark?.attrs?.href === 'string' ? mark.attrs.href : null
    const converted = $inlineOne(node)
    if (converted.length === 0) continue
    if (url) {
      if (!link || href !== url) {
        link = $createLinkNode(url, { rel: 'noopener noreferrer nofollow', target: '_blank' })
        href = url
        out.push(link)
      }
      link.append(...converted)
    } else {
      link = null
      href = null
      out.push(...converted)
    }
  }
  return out
}

/** The inline content of a run of blocks, with a line break between them. */
function $flatten(blocks: DocNode[]): LexicalNode[] {
  const out: LexicalNode[] = []
  for (const block of blocks) {
    if (out.length > 0) out.push($createLineBreakNode())
    out.push(...$inline(kids(block)))
  }
  return out
}

function $listItems(list: DocNode, type: ListType): LexicalNode[] {
  const items: LexicalNode[] = []
  for (const child of kids(list)) {
    const item = $createListItemNode(type === 'check' ? child.attrs?.checked === true : undefined)
    const blocks = kids(child)
    const nested = blocks.filter((b) => isListType(b.type))
    item.append(...$flatten(blocks.filter((b) => !isListType(b.type))))
    items.push(item)
    // Lexical keeps a nested list in its own item, placed after the item it belongs to.
    for (const sub of nested) {
      const wrapper = $createListItemNode()
      wrapper.append($list(sub))
      items.push(wrapper)
    }
  }
  return items
}

function isListType(type: string | undefined): boolean {
  return type === 'bulletList' || type === 'orderedList' || type === 'taskList'
}

function $list(node: DocNode): ElementNode {
  const type: ListType =
    node.type === 'orderedList' ? 'number' : node.type === 'taskList' ? 'check' : 'bullet'
  const start = Number(node.attrs?.start)
  const list = $createListNode(type, Number.isInteger(start) && start > 0 ? start : 1)
  list.append(...$listItems(node, type))
  return list
}

function $code(node: DocNode): LexicalNode {
  const language = node.attrs?.language
  const code = $createCodeNode(typeof language === 'string' && language ? language : undefined)
  const lines = kids(node)
    .map((c) => c.text ?? '')
    .join('')
    .split('\n')
  lines.forEach((line, i) => {
    if (i > 0) code.append($createLineBreakNode())
    if (line) code.append($createTextNode(line))
  })
  return code
}

function $table(node: DocNode): LexicalNode {
  const table = $createTableNode()
  kids(node).forEach((rowNode, rowIndex) => {
    const row = $createTableRowNode()
    for (const cellNode of kids(rowNode)) {
      const header =
        cellNode.type === 'tableHeader'
          ? rowIndex === 0
            ? TableCellHeaderStates.ROW
            : TableCellHeaderStates.COLUMN
          : TableCellHeaderStates.NO_STATUS
      const cell = $createTableCellNode(header)
      const colspan = Number(cellNode.attrs?.colspan)
      const rowspan = Number(cellNode.attrs?.rowspan)
      if (colspan > 1) cell.setColSpan(colspan)
      if (rowspan > 1) cell.setRowSpan(rowspan)
      const blocks = kids(cellNode).flatMap($block)
      cell.append(...(blocks.length > 0 ? blocks : [$createParagraphNode()]))
      row.append(cell)
    }
    table.append(row)
  })
  return table
}

function $block(node: DocNode): LexicalNode[] {
  switch (node.type) {
    case 'paragraph': {
      const paragraph = $createParagraphNode()
      paragraph.append(...$inline(kids(node)))
      align(paragraph, node)
      return [paragraph]
    }
    case 'heading': {
      const level = Math.min(Math.max(Number(node.attrs?.level) || 1, 1), 6)
      const heading = $createHeadingNode(`h${level}` as HeadingTagType)
      heading.append(...$inline(kids(node)))
      align(heading, node)
      return [heading]
    }
    case 'blockquote': {
      // Lexical quotes hold inline content; several paragraphs become one quote with breaks.
      const quote = $createQuoteNode()
      quote.append(...$flatten(kids(node)))
      return [quote]
    }
    case 'bulletList':
    case 'orderedList':
    case 'taskList':
      return [$list(node)]
    case 'codeBlock':
      return [$code(node)]
    case 'calcBlock':
      return [
        $createCalcBlockNode(
          kids(node)
            .map((c) => c.text ?? '')
            .join('')
        )
      ]
    case 'horizontalRule':
      return [$createHorizontalRuleNode()]
    case 'table':
      return [$table(node)]
    case 'text':
    case 'hardBreak':
    case 'wikilink':
    case 'emoji': {
      // Stray inline content at block level (hand-written imports) still gets a home.
      const paragraph = $createParagraphNode()
      paragraph.append(...$inline([node]))
      return [paragraph]
    }
    default:
      return kids(node).flatMap($block)
  }
}

/** Top-level block nodes for a stored note. Always returns at least one block. */
export function $pmToLexical(doc: DocNode | null | undefined): LexicalNode[] {
  const blocks = (doc?.content ?? []).flatMap($block)
  return blocks.length > 0 ? blocks : [$createParagraphNode()]
}

/** Whether a stored note still contains TipTap emoji nodes, which need the emoji data to read. */
export function hasEmojiNodes(doc: DocNode | null | undefined): boolean {
  if (!doc) return false
  if (doc.type === 'emoji') return true
  return (doc.content ?? []).some(hasEmojiNodes)
}
