import type { DocNode } from './types'

/** Ids of every note this doc links to via `wikilink` nodes, de-duplicated, in document order. */
export function extractWikilinkIds(doc: DocNode | null | undefined): number[] {
  const ids: number[] = []
  const walk = (node: DocNode): void => {
    if (node.type === 'wikilink') {
      const id = Number(node.attrs?.noteId)
      if (Number.isInteger(id) && id > 0 && !ids.includes(id)) ids.push(id)
      return
    }
    for (const c of node.content ?? []) walk(c)
  }
  if (doc) walk(doc)
  return ids
}
