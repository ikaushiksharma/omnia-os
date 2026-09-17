'use client'

import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext'
import { mergeRegister } from '@lexical/utils'
import {
  $createParagraphNode,
  $isElementNode,
  $isLineBreakNode,
  $isTextNode,
  $nodesOfType
} from 'lexical'
import { useEffect } from 'react'
import { evaluateBlock, isMathLoaded, loadMath } from '../calc/evaluate'
import {
  $createCalcLineNode,
  $isCalcBlockNode,
  CalcBlockNode,
  CalcLineNode
} from '../nodes/calc-node'

/**
 * Keeps calc blocks well formed and writes each line's result to a `data-result` attribute,
 * which CSS renders as generated content. Results are therefore never part of the document:
 * the caret never steps over them and a saved note contains only what the user typed.
 *
 * mathjs is large, so it is only fetched once a note actually has a calc block in it.
 */
export function CalcPlugin() {
  const [editor] = useLexicalComposerContext()

  useEffect(() => {
    const render = () => {
      editor.getEditorState().read(() => {
        for (const block of $nodesOfType(CalcBlockNode)) {
          const results = evaluateBlock(block.getTextContent())
          block.getChildren().forEach((line, i) => {
            const element = editor.getElementByKey(line.getKey())
            if (!element) return
            const result = results?.[i]
            if (result) {
              element.setAttribute('data-result', `= ${result.text}`)
              element.toggleAttribute('data-error', result.error === true)
            } else {
              element.removeAttribute('data-result')
              element.removeAttribute('data-error')
            }
          })
        }
      })
    }

    const ensureMath = () => {
      if (isMathLoaded()) return
      const needed = editor.getEditorState().read(() => $nodesOfType(CalcBlockNode).length > 0)
      if (needed) void loadMath().then(render)
    }

    ensureMath()
    render()

    return mergeRegister(
      // A calc block holds nothing but calc lines, always at least one.
      editor.registerNodeTransform(CalcBlockNode, (block) => {
        if (block.getChildrenSize() === 0) {
          block.append($createCalcLineNode())
          return
        }
        for (const child of block.getChildren()) {
          if (child instanceof CalcLineNode) continue
          const line = $createCalcLineNode()
          line.append(...($isElementNode(child) ? child.getChildren() : [child]))
          child.replace(line)
        }
      }),
      editor.registerNodeTransform(CalcLineNode, (line) => {
        if (!$isCalcBlockNode(line.getParent())) {
          // Dragged or pasted out of its block: an ordinary paragraph is the honest fallback.
          const paragraph = $createParagraphNode()
          paragraph.append(...line.getChildren())
          line.replace(paragraph)
          return
        }
        const children = line.getChildren()
        const breakAt = children.findIndex($isLineBreakNode)
        if (breakAt !== -1) {
          // Pasted multi-line text: one line node per line.
          const next = $createCalcLineNode()
          next.append(...children.slice(breakAt + 1))
          children[breakAt]?.remove()
          line.insertAfter(next)
          return
        }
        // Calculations are plain text — formatting would be lost on save anyway.
        for (const child of children) {
          if ($isTextNode(child) && child.getFormat() !== 0) child.setFormat(0)
        }
      }),
      editor.registerUpdateListener(({ dirtyElements, dirtyLeaves }) => {
        if (dirtyElements.size === 0 && dirtyLeaves.size === 0) return
        ensureMath()
        render()
      })
    )
  }, [editor])

  return null
}
