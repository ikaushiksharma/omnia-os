import {
  $convertToMarkdownString,
  $generateNodesFromMarkdownString,
  CHECK_LIST,
  type MultilineElementTransformer,
  type TextMatchTransformer,
  TRANSFORMERS,
  type Transformer
} from '@lexical/markdown'
import {
  $createTableCellNode,
  $createTableNode,
  $createTableRowNode,
  $isTableCellNode,
  $isTableNode,
  $isTableRowNode,
  TableCellHeaderStates,
  TableCellNode,
  TableNode,
  TableRowNode
} from '@lexical/table'
import { $createParagraphNode, type ElementNode, type LexicalNode } from 'lexical'
import { $createCalcBlockNode, $isCalcBlockNode, CalcBlockNode } from '../nodes/calc-node'
import { $isWikilinkNode, WikilinkNode } from '../nodes/wikilink-node'

/** Obsidian-compatible export. Import leaves `[[…]]` as text — a title alone has no note id. */
const WIKILINK: TextMatchTransformer = {
  dependencies: [WikilinkNode],
  export: (node) => ($isWikilinkNode(node) ? `[[${node.getLabel()}]]` : null),
  // Matched only on export; there is nothing to turn `[[Title]]` back into while typing.
  regExp: /$^/,
  type: 'text-match'
}

const CALC: MultilineElementTransformer = {
  dependencies: [CalcBlockNode],
  export: (node) =>
    $isCalcBlockNode(node) ? `\`\`\`calc\n${node.getTextContent()}\n\`\`\`` : null,
  regExpStart: /^[ \t]*```calc[ \t]*$/,
  regExpEnd: /^[ \t]*```[ \t]*$/,
  replace: (rootNode, _children, _startMatch, _endMatch, linesInBetween) => {
    rootNode.append($createCalcBlockNode((linesInBetween ?? []).join('\n')))
    return true
  },
  type: 'multiline-element'
}

// ── GFM tables ──────────────────────────────────────────────────────────────

const TABLE_ROW = /^[ \t]*\|(.*)\|[ \t]*$/
const TABLE_DIVIDER = /^[ \t]*\|[ \t]*:?-+:?[ \t]*(\|[ \t]*:?-+:?[ \t]*)*\|[ \t]*$/

const splitRow = (line: string): string[] =>
  (TABLE_ROW.exec(line)?.[1] ?? '').split('|').map((c) => c.trim())

function $cellContent(markdown: string): LexicalNode[] {
  const nodes = $generateNodesFromMarkdownString(markdown, TRANSFORMERS)
  return nodes.length > 0 ? nodes : [$createParagraphNode()]
}

function $buildTable(rows: string[][], hasHeader: boolean): TableNode {
  const table = $createTableNode()
  const width = Math.max(...rows.map((r) => r.length))
  rows.forEach((cells, rowIndex) => {
    const row = $createTableRowNode()
    for (let i = 0; i < width; i++) {
      const cell = $createTableCellNode(
        hasHeader && rowIndex === 0 ? TableCellHeaderStates.ROW : TableCellHeaderStates.NO_STATUS
      )
      cell.append(...$cellContent(cells[i] ?? ''))
      row.append(cell)
    }
    table.append(row)
  })
  return table
}

const TABLE: MultilineElementTransformer = {
  dependencies: [TableNode, TableRowNode, TableCellNode],
  export: (node, traverseChildren) => {
    if (!$isTableNode(node)) return null
    const lines: string[] = []
    let columns = 0
    for (const rowNode of node.getChildren()) {
      if (!$isTableRowNode(rowNode)) continue
      const cells = rowNode
        .getChildren()
        .filter($isTableCellNode)
        .map((cell) =>
          traverseChildren(cell)
            .replace(/\s*\n\s*/g, ' ')
            .replace(/\|/g, '\\|')
            .trim()
        )
      columns = Math.max(columns, cells.length)
      lines.push(`| ${cells.join(' | ')} |`)
    }
    if (lines.length === 0) return null
    // GFM needs the divider right after the first row for the table to render at all.
    lines.splice(1, 0, `|${' --- |'.repeat(columns)}`)
    return lines.join('\n')
  },
  regExpStart: TABLE_ROW,
  handleImportAfterStartMatch: ({ lines, rootNode, startLineIndex }) => {
    const raw: string[] = []
    let index = startLineIndex
    let hasHeader = false
    for (; index < lines.length; index++) {
      const line = lines[index] ?? ''
      if (!TABLE_ROW.test(line)) break
      if (TABLE_DIVIDER.test(line)) {
        hasHeader = raw.length === 1
        continue
      }
      raw.push(line)
    }
    if (raw.length === 0) return null
    rootNode.append($buildTable(raw.map(splitRow), hasHeader))
    return [true, index - 1]
  },
  replace: () => false,
  type: 'multiline-element'
}

/**
 * Custom transformers come first: `TABLE` and `CALC` would otherwise be eaten by the code and
 * paragraph transformers. `CHECK_LIST` has to be added by hand — it is not in `TRANSFORMERS`, and
 * without it to-do lists export and import as plain bullets.
 */
export const NOTE_TRANSFORMERS: Transformer[] = [CALC, TABLE, WIKILINK, CHECK_LIST, ...TRANSFORMERS]

/** The note as Markdown, read inside an editor state. */
export function $noteMarkdown(node?: ElementNode): string {
  return $convertToMarkdownString(NOTE_TRANSFORMERS, node)
}
