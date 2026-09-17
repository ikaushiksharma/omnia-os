/**
 * The stored note format: ProseMirror JSON, described without depending on an editor.
 *
 * The web app edits notes in Lexical and converts at the editor boundary, so this shape stays
 * the one thing the API, search, the note graph, version history and exports all agree on.
 */
export interface DocNode {
  type?: string
  text?: string
  attrs?: Record<string, unknown>
  marks?: { type: string; attrs?: Record<string, unknown> }[]
  content?: DocNode[]
}
