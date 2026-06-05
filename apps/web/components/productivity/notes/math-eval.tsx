import { Extension } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { all, create } from 'mathjs'

// Initialize mathjs with safe configuration
// biome-ignore lint/suspicious/noExplicitAny: mathjs requires any here
const math = create(all as any)

export const MathEvaluator = Extension.create({
  name: 'mathEvaluator',

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey('mathEvaluator'),

        state: {
          init() {
            return DecorationSet.empty
          },
          apply(tr, oldSet, _oldState, newState) {
            if (!tr.docChanged) return oldSet.map(tr.mapping, tr.doc)

            const decorations: Decoration[] = []
            // biome-ignore lint/suspicious/noExplicitAny: scope values can be anything
            const scope: Record<string, any> = {}

            newState.doc.descendants((node, pos) => {
              if (node.isBlock) {
                const text = node.textContent
                if (!text) return

                let lineStartOffset = 0
                const parts = text.split('\n')

                parts.forEach((line) => {
                  try {
                    // 1. Check for variable assignment like "x = 5"
                    if (line.includes('=') && !line.trim().endsWith('=')) {
                      const assignMatch = line.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*([^=]+)$/)
                      if (assignMatch?.[1] && assignMatch[2]) {
                        const varName = assignMatch[1]
                        const expr = assignMatch[2]
                        scope[varName] = math.evaluate(expr.trim(), scope)

                        // Highlight the variable definition
                        const start = pos + 1 + lineStartOffset + line.indexOf(varName)
                        decorations.push(
                          Decoration.inline(start, start + varName.length, {
                            class: 'font-semibold text-primary bg-primary/10 rounded px-1'
                          })
                        )

                        // We also want to highlight variables within the assignment expression (if any)
                        Object.keys(scope).forEach((existingVar) => {
                          if (existingVar === varName || existingVar === 'ans') return
                          const regex = new RegExp(`\\b${existingVar}\\b`, 'g')
                          for (const m of expr.matchAll(regex)) {
                            // Find the offset of 'expr' inside the line
                            const exprOffset = line.indexOf(expr)
                            const startMatch =
                              pos + 1 + lineStartOffset + exprOffset + (m.index || 0)
                            decorations.push(
                              Decoration.inline(startMatch, startMatch + existingVar.length, {
                                class: 'font-semibold text-primary bg-primary/10 rounded px-1'
                              })
                            )
                          }
                        })

                        lineStartOffset += line.length + 1
                        return
                      }
                    }

                    // 2. Check if it's an expression awaiting evaluation
                    const match = line.match(/([^=]+)=\s*([^=]*)$/)
                    if (match?.[1]) {
                      const expression = match[1]

                      // Identify variables in this expression and highlight them
                      Object.keys(scope).forEach((varName) => {
                        if (varName === 'ans') return
                        // Use regex to find variable usage in the expression
                        const regex = new RegExp(`\\b${varName}\\b`, 'g')
                        for (const m of expression.matchAll(regex)) {
                          const startMatch = pos + 1 + lineStartOffset + (m.index || 0)
                          decorations.push(
                            Decoration.inline(startMatch, startMatch + varName.length, {
                              class: 'font-semibold text-primary bg-primary/10 rounded px-1'
                            })
                          )
                        }
                      })

                      // For evaluation logic (handled in appendTransaction)
                      if (expression.trim()) {
                        scope.ans = math.evaluate(expression.trim(), scope)
                      }
                    }
                  } catch (_err) {
                    // Fail silently
                  }
                  lineStartOffset += line.length + 1
                })
              }
            })

            return DecorationSet.create(newState.doc, decorations)
          }
        },
        props: {
          decorations(state) {
            return this.getState(state)
          }
        },

        appendTransaction(transactions, _oldState, newState) {
          // Only trigger evaluation if the doc content actually changed
          const docChanged = transactions.some((tr) => tr.docChanged)
          if (!docChanged) return

          // biome-ignore lint/suspicious/noExplicitAny: scope values can be anything
          const scope: Record<string, any> = {}
          const tr = newState.tr
          let modified = false

          // Walk through every block node (e.g., paragraphs, headings)
          newState.doc.descendants((node, pos) => {
            if (node.isBlock) {
              const text = node.textContent
              if (!text) return

              if (text.includes('=')) {
                const parts = text.split('\n')
                let lineStartOffset = 0

                parts.forEach((line) => {
                  try {
                    // 1. Check if it's a variable assignment like "x = 5"
                    if (line.includes('=') && !line.trim().endsWith('=')) {
                      const assignMatch = line.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*([^=]+)$/)
                      if (assignMatch?.[1] && assignMatch[2]) {
                        const varName = assignMatch[1]
                        const expr = assignMatch[2]
                        scope[varName] = math.evaluate(expr.trim(), scope)
                        lineStartOffset += line.length + 1
                        return
                      }
                    }

                    // 2. Check if it's an expression awaiting evaluation like "x + 10 ="
                    const match = line.match(/([^=]+)=\s*([^=]*)$/)
                    if (match?.[1]) {
                      const expression = match[1].trim()
                      const existingResult = match[2] || ''

                      if (expression) {
                        // Evaluate expression using the current variable scope
                        const result = math.evaluate(expression, scope)
                        const formattedResult =
                          typeof result === 'number'
                            ? ` ${Number(result.toFixed(4)).toString()}`
                            : ` ${String(result)}`

                        // If result changed or wasn't there, update document inline
                        if (existingResult !== formattedResult && String(result) !== 'undefined') {
                          const eqIndex = line.lastIndexOf('=')
                          const targetStart = pos + 1 + lineStartOffset + eqIndex + 1
                          const targetEnd = pos + 1 + lineStartOffset + line.length

                          tr.insertText(formattedResult, targetStart, targetEnd)
                          modified = true

                          // Store result in scope under a fallback variable "ans"
                          scope.ans = result
                        }
                      }
                    }
                  } catch (_err) {
                    // Fail silently on invalid math/syntax while typing
                  }
                  lineStartOffset += line.length + 1
                })
              }
            }
          })

          return modified ? tr : undefined
        }
      })
    ]
  }
})
