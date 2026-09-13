import { Extension } from '@tiptap/core'
import type { Node as PMNode } from '@tiptap/pm/model'
import { Plugin, PluginKey, TextSelection } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'

export interface SearchMatch {
  from: number
  to: number
}

interface SearchState {
  query: string
  caseSensitive: boolean
  matches: SearchMatch[]
  current: number
  decorations: DecorationSet
}

export const searchKey = new PluginKey<SearchState>('searchReplace')

// Inline nodes that aren't text (wikilinks, hard breaks) occupy one position each; this
// placeholder keeps string indexes and document positions aligned.
const OBJECT = '￼'

/**
 * Finds matches per textblock, so a match can span formatting ("**bo**ld" still matches
 * "bold"). Positions are exact: character i of a block starting at `pos` is at `pos + 1 + i`
 * — the old find bar was off by one here.
 */
export function findMatches(doc: PMNode, query: string, caseSensitive: boolean): SearchMatch[] {
  if (!query) return []
  const needle = caseSensitive ? query : query.toLowerCase()
  const matches: SearchMatch[] = []
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true
    let text = ''
    node.forEach((child) => {
      text += child.isText ? (child.text ?? '') : OBJECT.repeat(child.nodeSize)
    })
    const hay = caseSensitive ? text : text.toLowerCase()
    for (let i = hay.indexOf(needle); i !== -1; i = hay.indexOf(needle, i + needle.length)) {
      matches.push({ from: pos + 1 + i, to: pos + 1 + i + needle.length })
    }
    return false
  })
  return matches
}

function decorate(doc: PMNode, matches: SearchMatch[], current: number) {
  return DecorationSet.create(
    doc,
    matches.map((m, i) =>
      Decoration.inline(m.from, m.to, {
        class: i === current ? 'search-match is-current' : 'search-match'
      })
    )
  )
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    searchReplace: {
      setSearch: (query: string, caseSensitive?: boolean) => ReturnType
      clearSearch: () => ReturnType
      nextMatch: () => ReturnType
      previousMatch: () => ReturnType
      replaceMatch: (replacement: string) => ReturnType
      replaceAllMatches: (replacement: string) => ReturnType
    }
  }
}

export const SearchReplace = Extension.create({
  name: 'searchReplace',

  addCommands() {
    const select =
      (current: number) =>
      ({
        tr,
        state,
        dispatch
      }: {
        tr: import('@tiptap/pm/state').Transaction
        state: import('@tiptap/pm/state').EditorState
        dispatch?: unknown
      }) => {
        const s = searchKey.getState(state)
        const m = s?.matches[current]
        if (!s || !m) return false
        if (dispatch) {
          tr.setMeta(searchKey, { current })
            .setSelection(TextSelection.create(tr.doc, m.from, m.to))
            .scrollIntoView()
        }
        return true
      }
    return {
      setSearch:
        (query, caseSensitive = false) =>
        ({ tr, dispatch }) => {
          if (dispatch) tr.setMeta(searchKey, { query, caseSensitive, current: 0 })
          return true
        },
      clearSearch:
        () =>
        ({ tr, dispatch }) => {
          if (dispatch) tr.setMeta(searchKey, { query: '', current: 0 })
          return true
        },
      nextMatch: () => (props) => {
        const s = searchKey.getState(props.state)
        if (!s?.matches.length) return false
        return select((s.current + 1) % s.matches.length)(props)
      },
      previousMatch: () => (props) => {
        const s = searchKey.getState(props.state)
        if (!s?.matches.length) return false
        return select((s.current - 1 + s.matches.length) % s.matches.length)(props)
      },
      replaceMatch:
        (replacement) =>
        ({ tr, state, dispatch }) => {
          const s = searchKey.getState(state)
          const m = s?.matches[s.current]
          if (!m) return false
          if (dispatch) {
            if (replacement) tr.insertText(replacement, m.from, m.to)
            else tr.delete(m.from, m.to)
          }
          return true
        },
      replaceAllMatches:
        (replacement) =>
        ({ tr, state, dispatch }) => {
          const s = searchKey.getState(state)
          if (!s?.matches.length) return false
          if (dispatch) {
            // Back to front, so earlier positions stay valid; one transaction = one undo step.
            for (const m of [...s.matches].reverse()) {
              if (replacement) tr.insertText(replacement, m.from, m.to)
              else tr.delete(m.from, m.to)
            }
          }
          return true
        }
    }
  },

  addProseMirrorPlugins() {
    return [
      new Plugin<SearchState>({
        key: searchKey,
        state: {
          init: () => ({
            query: '',
            caseSensitive: false,
            matches: [],
            current: 0,
            decorations: DecorationSet.empty
          }),
          apply: (tr, prev) => {
            const meta = tr.getMeta(searchKey) as Partial<SearchState> | undefined
            if (!meta && !tr.docChanged) return prev
            const query = meta?.query ?? prev.query
            const caseSensitive = meta?.caseSensitive ?? prev.caseSensitive
            const matches = findMatches(tr.doc, query, caseSensitive)
            const current = Math.min(meta?.current ?? prev.current, Math.max(0, matches.length - 1))
            return {
              query,
              caseSensitive,
              matches,
              current,
              decorations: decorate(tr.doc, matches, current)
            }
          }
        },
        props: {
          decorations: (state) => searchKey.getState(state)?.decorations
        }
      })
    ]
  }
})
