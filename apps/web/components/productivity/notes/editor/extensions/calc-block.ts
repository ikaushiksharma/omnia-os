import { Node, textblockTypeInputRule } from '@tiptap/core'
import type { Node as PMNode } from '@tiptap/pm/model'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view'
import { evaluateBlock, isMathLoaded, loadMath } from '../calc/evaluate'

const calcKey = new PluginKey<DecorationSet>('calcResults')

function resultWidget(text: string, error?: boolean) {
  return () => {
    const span = document.createElement('span')
    span.className = error ? 'calc-result is-error' : 'calc-result'
    span.textContent = `= ${text}`
    span.setAttribute('aria-hidden', 'true')
    return span
  }
}

function hasCalc(doc: PMNode): boolean {
  let found = false
  doc.descendants((node) => {
    if (found) return false
    if (node.type.name === 'calcBlock') found = true
    return !node.isTextblock
  })
  return found
}

/** Only calc blocks are visited — other blocks' text is never read, so typing prose costs nothing. */
function buildDecorations(doc: PMNode): DecorationSet {
  if (!isMathLoaded()) return DecorationSet.empty
  const decorations: Decoration[] = []
  doc.descendants((node, pos) => {
    if (node.type.name !== 'calcBlock') return !node.isTextblock
    const text = node.textContent
    const results = evaluateBlock(text)
    if (!results) return false
    let offset = pos + 1
    text.split('\n').forEach((line, i) => {
      const end = offset + line.length
      const r = results[i]
      if (r) {
        decorations.push(
          Decoration.widget(end, resultWidget(r.text, r.error), {
            side: 1,
            ignoreSelection: true,
            key: `calc-${i}-${r.text}`
          })
        )
      }
      offset = end + 1
    })
    return false
  })
  return DecorationSet.create(doc, decorations)
}

/**
 * A plain-text block evaluated line by line ("5 km to mi", "rent = 1200", "rent * 12").
 * Results are widget decorations — they're never inserted into the document, so the caret never
 * jumps and saved notes contain only what the user typed. Replaces the old plugin that
 * rewrote any line containing "=".
 */
export const CalcBlock = Node.create({
  name: 'calcBlock',
  group: 'block',
  content: 'text*',
  marks: '',
  code: true,
  defining: true,

  parseHTML() {
    return [{ tag: 'pre[data-type="calc"]', preserveWhitespace: 'full' }]
  },

  renderHTML() {
    return ['pre', { 'data-type': 'calc', class: 'calc-block', spellcheck: 'false' }, ['code', 0]]
  },

  renderText({ node }) {
    return node.textContent
  },

  renderMarkdown: (node) => {
    const text = (node.content ?? []).map((c) => c.text ?? '').join('')
    return `\`\`\`calc\n${text}\n\`\`\``
  },

  addInputRules() {
    return [textblockTypeInputRule({ find: /^```calc[\s\n]$/, type: this.type })]
  },

  addKeyboardShortcuts() {
    return {
      // Backspace in an empty calc block turns it back into a paragraph.
      Backspace: () => {
        const { $from, empty } = this.editor.state.selection
        if (!empty || $from.parent.type !== this.type || $from.parent.textContent.length > 0)
          return false
        return this.editor.commands.setNode('paragraph')
      }
    }
  },

  addProseMirrorPlugins() {
    let view: EditorView | null = null
    const ensureLoaded = (doc: PMNode) => {
      if (isMathLoaded() || !hasCalc(doc)) return
      void loadMath().then(() => {
        if (view && !view.isDestroyed) view.dispatch(view.state.tr.setMeta(calcKey, 'loaded'))
      })
    }
    return [
      new Plugin<DecorationSet>({
        key: calcKey,
        state: {
          init: (_, state) => {
            ensureLoaded(state.doc)
            return buildDecorations(state.doc)
          },
          apply: (tr, old) => {
            if (tr.getMeta(calcKey) === 'loaded') return buildDecorations(tr.doc)
            if (!tr.docChanged) return old
            ensureLoaded(tr.doc)
            return buildDecorations(tr.doc)
          }
        },
        view: (v) => {
          view = v
          return {
            destroy: () => {
              view = null
            }
          }
        },
        props: {
          decorations: (state) => calcKey.getState(state)
        }
      })
    ]
  }
})
