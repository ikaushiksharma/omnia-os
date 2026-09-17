import {
  $applyNodeReplacement,
  $createParagraphNode,
  $createTextNode,
  ElementNode,
  type LexicalNode,
  type RangeSelection,
  type SerializedElementNode
} from 'lexical'

/**
 * A plain-text block evaluated line by line ("5 km to mi", "rent = 1200", "rent * 12").
 *
 * Each line is its own node so its result can be written to a `data-result` attribute and
 * rendered with CSS generated content (see calc-plugin). Results are therefore never part of
 * the document: the caret never jumps over them and saved notes contain only what was typed.
 */
export class CalcBlockNode extends ElementNode {
  static getType(): string {
    return 'calc-block'
  }

  static clone(node: CalcBlockNode): CalcBlockNode {
    return new CalcBlockNode(node.__key)
  }

  static importJSON(serialized: SerializedElementNode): CalcBlockNode {
    return $createCalcBlockNode().updateFromJSON(serialized)
  }

  createDOM(): HTMLElement {
    const pre = document.createElement('pre')
    pre.className = 'calc-block'
    pre.setAttribute('data-type', 'calc')
    pre.spellcheck = false
    return pre
  }

  updateDOM(): boolean {
    return false
  }

  canIndent(): boolean {
    return false
  }

  /** Lines, not paragraphs: the document text is exactly what the user typed. */
  getTextContent(): string {
    return this.getChildren()
      .map((child) => child.getTextContent())
      .join('\n')
  }
}

export class CalcLineNode extends ElementNode {
  static getType(): string {
    return 'calc-line'
  }

  static clone(node: CalcLineNode): CalcLineNode {
    return new CalcLineNode(node.__key)
  }

  static importJSON(serialized: SerializedElementNode): CalcLineNode {
    return $createCalcLineNode().updateFromJSON(serialized)
  }

  createDOM(): HTMLElement {
    const div = document.createElement('div')
    div.className = 'calc-line'
    return div
  }

  updateDOM(): boolean {
    return false
  }

  canIndent(): boolean {
    return false
  }

  /** Enter adds another line rather than ending the block. */
  insertNewAfter(_selection: RangeSelection, restoreSelection = true): CalcLineNode {
    const line = $createCalcLineNode()
    this.insertAfter(line, restoreSelection)
    return line
  }

  /**
   * Backspace at the very start of the first line. An empty block becomes a paragraph, as it did
   * before; a block with content swallows the keystroke instead of letting the default merge
   * pull the calculation into the paragraph above. Later lines fall through and merge upwards
   * inside the block, which is what you want.
   */
  collapseAtStart(): boolean {
    const block = this.getParent()
    if (!$isCalcBlockNode(block) || block.getFirstChild() !== this) return false
    if (block.getTextContent().length === 0) {
      const paragraph = $createParagraphNode()
      block.replace(paragraph)
      paragraph.select()
    }
    return true
  }
}

/** With no text the block is left empty, so callers that move content in don't get a blank line. */
export function $createCalcBlockNode(text?: string): CalcBlockNode {
  const block = $applyNodeReplacement(new CalcBlockNode())
  if (text === undefined) return block
  for (const line of text.split('\n')) {
    const node = $createCalcLineNode()
    if (line) node.append($createTextNode(line))
    block.append(node)
  }
  return block
}

export function $createCalcLineNode(): CalcLineNode {
  return $applyNodeReplacement(new CalcLineNode())
}

export function $isCalcBlockNode(node: LexicalNode | null | undefined): node is CalcBlockNode {
  return node instanceof CalcBlockNode
}

export function $isCalcLineNode(node: LexicalNode | null | undefined): node is CalcLineNode {
  return node instanceof CalcLineNode
}
