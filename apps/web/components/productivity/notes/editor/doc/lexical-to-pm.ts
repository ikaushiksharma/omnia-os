import { $isCodeNode } from '@lexical/code'
import { $isLinkNode } from '@lexical/link'
import { $isListItemNode, $isListNode, type ListNode } from '@lexical/list'
import { $isHorizontalRuleNode } from '@lexical/react/LexicalHorizontalRuleNode'
import { $isHeadingNode, $isQuoteNode } from '@lexical/rich-text'
import {
  $isTableCellNode,
  $isTableNode,
  $isTableRowNode,
  TableCellHeaderStates,
  type TableCellNode
} from '@lexical/table'
import type { DocNode } from '@repo/core'
import {
  $getRoot,
  $isElementNode,
  $isLineBreakNode,
  $isParagraphNode,
  $isTextNode,
  type ElementNode,
  type LexicalNode,
  type TextFormatType,
  type TextNode
} from 'lexical'
import { $isCalcBlockNode } from '../nodes/calc-node'
import { $isWikilinkNode } from '../nodes/wikilink-node'

/*
 * Lexical nodes → ProseMirror JSON (the stored note format). Run inside an editor state `read`.
 */

const FORMAT_MARKS: [TextFormatType, string][] = [
  ['bold', 'bold'],
  ['italic', 'italic'],
  ['underline', 'underline'],
  ['strikethrough', 'strike'],
  ['code', 'code'],
  ['highlight', 'highlight'],
  ['superscript', 'superscript'],
  ['subscript', 'subscript']
]

type Mark = { type: string; attrs?: Record<string, unknown> }

const block = (type: string, content: DocNode[], attrs?: Record<string, unknown>): DocNode => ({
  type,
  ...(attrs && { attrs }),
  ...(content.length > 0 && { content })
})

function textMarks(node: TextNode): Mark[] {
  const marks: Mark[] = []
  for (const [format, mark] of FORMAT_MARKS) if (node.hasFormat(format)) marks.push({ type: mark })
  const color = /color:\s*([^;]+)/.exec(node.getStyle())?.[1]
  if (color) marks.push({ type: 'textStyle', attrs: { color: color.trim() } })
  return marks
}

function inline(node: LexicalNode, inherited: Mark[] = []): DocNode[] {
  if ($isTextNode(node)) {
    const text = node.getTextContent()
    if (!text) return []
    const marks = [...inherited, ...textMarks(node)]
    return [{ type: 'text', text, ...(marks.length > 0 && { marks }) }]
  }
  if ($isLineBreakNode(node)) return [{ type: 'hardBreak' }]
  if ($isWikilinkNode(node)) {
    return [{ type: 'wikilink', attrs: { noteId: node.getNoteId(), label: node.getLabel() } }]
  }
  if ($isLinkNode(node)) {
    const mark: Mark = { type: 'link', attrs: { href: node.getURL(), target: '_blank' } }
    return node.getChildren().flatMap((child) => inline(child, [...inherited, mark]))
  }
  if ($isElementNode(node)) return node.getChildren().flatMap((child) => inline(child, inherited))
  return []
}

const inlineOf = (node: ElementNode): DocNode[] => node.getChildren().flatMap((c) => inline(c))

function alignAttrs(node: ElementNode): Record<string, unknown> | undefined {
  const format = node.getFormatType()
  return format && format !== 'left' ? { textAlign: format } : undefined
}

/** Inline content split back into paragraphs on line breaks, for blockquotes and list items. */
function paragraphs(content: DocNode[]): DocNode[] {
  const out: DocNode[] = []
  let current: DocNode[] = []
  for (const node of content) {
    if (node.type === 'hardBreak') {
      out.push(block('paragraph', current))
      current = []
    } else {
      current.push(node)
    }
  }
  out.push(block('paragraph', current))
  return out
}

function list(node: ListNode): DocNode {
  const type = node.getListType()
  const pmType = type === 'number' ? 'orderedList' : type === 'check' ? 'taskList' : 'bulletList'
  const itemType = type === 'check' ? 'taskItem' : 'listItem'
  const items: DocNode[] = []
  for (const child of node.getChildren()) {
    if (!$isListItemNode(child)) continue
    const nested = child.getChildren().filter($isListNode)
    if (nested.length > 0 && child.getChildrenSize() === nested.length) {
      // A nesting-only item: ProseMirror keeps the sub-list inside the item above it.
      const previous = items[items.length - 1]
      if (previous) previous.content = [...(previous.content ?? []), ...nested.map(list)]
      else items.push({ ...emptyItem(itemType, type), content: nested.map(list) })
      continue
    }
    const content = paragraphs(inlineOf(child))
    items.push({
      type: itemType,
      ...(type === 'check' && { attrs: { checked: child.getChecked() === true } }),
      content
    })
  }
  const start = node.getStart()
  return {
    type: pmType,
    ...(pmType === 'orderedList' && start !== 1 && { attrs: { start } }),
    ...(items.length > 0 && { content: items })
  }
}

const emptyItem = (itemType: string, listType: string): DocNode => ({
  type: itemType,
  ...(listType === 'check' && { attrs: { checked: false } })
})

function cell(node: TableCellNode, rowIndex: number): DocNode {
  const isHeader =
    node.getHeaderStyles() !== TableCellHeaderStates.NO_STATUS &&
    (rowIndex === 0 || node.hasHeaderState(TableCellHeaderStates.COLUMN))
  const content = node.getChildren().flatMap(blockOf)
  return {
    type: isHeader ? 'tableHeader' : 'tableCell',
    attrs: { colspan: node.getColSpan(), rowspan: node.getRowSpan(), colwidth: null },
    content: content.length > 0 ? content : [{ type: 'paragraph' }]
  }
}

function table(node: LexicalNode): DocNode {
  const rows: DocNode[] = []
  if (!$isElementNode(node)) return { type: 'table' }
  node.getChildren().forEach((rowNode, rowIndex) => {
    if (!$isTableRowNode(rowNode)) return
    rows.push({
      type: 'tableRow',
      content: rowNode
        .getChildren()
        .filter($isTableCellNode)
        .map((c) => cell(c, rowIndex))
    })
  })
  return block('table', rows)
}

function blockOf(node: LexicalNode): DocNode[] {
  if ($isHeadingNode(node)) {
    const level = Math.min(Number(node.getTag().slice(1)) || 1, 4)
    return [block('heading', inlineOf(node), { level, ...alignAttrs(node) })]
  }
  if ($isQuoteNode(node)) return [block('blockquote', paragraphs(inlineOf(node)))]
  if ($isListNode(node)) return [list(node)]
  if ($isCodeNode(node)) {
    const text = node.getTextContent()
    return [
      {
        type: 'codeBlock',
        attrs: { language: node.getLanguage() ?? null },
        ...(text && { content: [{ type: 'text', text }] })
      }
    ]
  }
  if ($isCalcBlockNode(node)) {
    const text = node.getTextContent()
    return [{ type: 'calcBlock', ...(text && { content: [{ type: 'text', text }] }) }]
  }
  if ($isHorizontalRuleNode(node)) return [{ type: 'horizontalRule' }]
  if ($isTableNode(node)) return [table(node)]
  if ($isParagraphNode(node)) return [block('paragraph', inlineOf(node), alignAttrs(node))]
  if ($isElementNode(node)) {
    // An unknown element still carries its text rather than silently dropping it.
    return node.isInline()
      ? [block('paragraph', inline(node))]
      : node.getChildren().flatMap(blockOf)
  }
  const asInline = inline(node)
  return asInline.length > 0 ? [block('paragraph', asInline)] : []
}

/** The editor's document in the stored format. Always a valid `doc` with at least one block. */
export function $lexicalToPm(): DocNode {
  const content = $getRoot().getChildren().flatMap(blockOf)
  return { type: 'doc', content: content.length > 0 ? content : [{ type: 'paragraph' }] }
}
