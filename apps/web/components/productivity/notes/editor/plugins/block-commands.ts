import { $createCodeNode } from '@lexical/code'
import { $createHeadingNode, $createQuoteNode } from '@lexical/rich-text'
import { $setBlocksType } from '@lexical/selection'
import {
  $isTableCellNode,
  $isTableNode,
  $isTableRowNode,
  $setTableRowIsHeader,
  TableCellHeaderStates,
  type TableNode
} from '@lexical/table'
import { $findMatchingParent } from '@lexical/utils'
import {
  $createLineBreakNode,
  $createParagraphNode,
  $createTextNode,
  $getSelection,
  $isRangeSelection,
  type ElementNode
} from 'lexical'
import { $createCalcBlockNode, $isCalcBlockNode } from '../nodes/calc-node'
import { $blockOf, type BlockType } from './use-toolbar-state'

const CREATE: Record<BlockType, () => ElementNode> = {
  paragraph: $createParagraphNode,
  h1: () => $createHeadingNode('h1'),
  h2: () => $createHeadingNode('h2'),
  h3: () => $createHeadingNode('h3'),
  blockquote: $createQuoteNode,
  codeBlock: () => $createCodeNode(),
  calcBlock: () => $createCalcBlockNode()
}

/** Lines of a calc block become one node of the new type, or one node per line for prose. */
function $fromCalcLines(lines: string[], type: BlockType): ElementNode[] {
  if (type === 'codeBlock' || type === 'blockquote') {
    const node = CREATE[type]()
    lines.forEach((line, i) => {
      if (i > 0) node.append($createLineBreakNode())
      if (line) node.append($createTextNode(line))
    })
    return [node]
  }
  return lines.map((line) => {
    const node = CREATE[type]()
    if (line) node.append($createTextNode(line))
    return node
  })
}

/**
 * Changes the block under the caret. Calc blocks are handled explicitly: their content lives in
 * line nodes, which `$setBlocksType` would replace individually and leave the block behind.
 */
export function $setNoteBlock(type: BlockType): void {
  const selection = $getSelection()
  if (!$isRangeSelection(selection)) return
  const block = $blockOf(selection.anchor.getNode())
  if ($isCalcBlockNode(block)) {
    if (type === 'calcBlock') return
    const lines = block.getChildren().map((line) => line.getTextContent())
    const replacements = $fromCalcLines(lines.length > 0 ? lines : [''], type)
    for (const node of [...replacements].reverse()) block.insertAfter(node)
    block.remove()
    replacements[0]?.selectStart()
    return
  }
  $setBlocksType(selection, CREATE[type])
}

export function $selectedTable(): TableNode | null {
  const selection = $getSelection()
  if (!$isRangeSelection(selection)) return null
  const table = $findMatchingParent(selection.anchor.getNode(), $isTableNode)
  return $isTableNode(table) ? table : null
}

export function $toggleHeaderRow(): void {
  const table = $selectedTable()
  if (!table) return
  const first = table.getFirstChild()
  const isHeader =
    $isTableRowNode(first) &&
    first
      .getChildren()
      .some((cell) => $isTableCellNode(cell) && cell.hasHeaderState(TableCellHeaderStates.ROW))
  $setTableRowIsHeader(table, 0, !isHeader)
}

export function $deleteTable(): void {
  const table = $selectedTable()
  if (!table) return
  table.selectPrevious()
  table.remove()
}
