import { Extension } from '@tiptap/core'
import { Plugin, PluginKey, Selection, TextSelection } from '@tiptap/pm/state'

/**
 * Chrome's double-click can produce selections that straddle a block boundary without really
 * selecting anything on one side of it:
 *   - on the last word of a block, it selects through the line break into offset 0 of the next;
 *   - in the empty space right of a line, it selects the next word — in the *next* block —
 *     starting from the very end of this one.
 * Typing over either deletes the boundary and merges the blocks (a calc or code block's lines
 * end up inside the paragraph above).
 *
 * For mouse-made selections (ProseMirror tags them with the "pointer" meta) the empty side is
 * trimmed off, so the selection covers only what was actually highlighted. Keyboard selections
 * are never touched.
 */
export const SelectionGuard = Extension.create({
  name: 'selectionGuard',

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey('selectionGuard'),
        appendTransaction(transactions, _old, state) {
          if (!transactions.some((tr) => tr.selectionSet && tr.getMeta('pointer'))) return null
          const sel = state.selection
          if (!(sel instanceof TextSelection) || sel.empty) return null
          let { from, to } = sel
          const { $from, $to } = sel
          if ($from.sameParent($to)) return null
          // Ends at the very start of a later block → end at the close of the previous one.
          if ($to.parentOffset === 0) to = Selection.near(state.doc.resolve($to.before()), -1).from
          // Starts at the very end of a block → start where the selected text actually begins.
          if ($from.parentOffset === $from.parent.content.size)
            from = Selection.near(state.doc.resolve($from.after()), 1).from
          if (from === sel.from && to === sel.to) return null
          // Nothing was really selected: leave a caret where the double-click happened.
          if (from >= to) return state.tr.setSelection(TextSelection.create(state.doc, sel.anchor))
          const forward = sel.anchor <= sel.head
          return state.tr.setSelection(
            forward
              ? TextSelection.create(state.doc, from, to)
              : TextSelection.create(state.doc, to, from)
          )
        }
      })
    ]
  }
})
