import { NOTE_EXCERPT_LENGTH } from './constants'
import type { DocNode } from './types'

const INLINE_TYPES = new Set(['text', 'hardBreak', 'wikilink', 'emoji', 'mention'])

/**
 * Flattens a note document to text for search, excerpts and word counts. Blocks are separated by
 * newlines, so words in adjacent paragraphs never fuse; wikilinks contribute their label.
 */
export function docToPlainText(doc: DocNode | null | undefined): string {
  if (!doc) return ''
  const blocks: string[] = []
  const walk = (node: DocNode, sink: string[]): void => {
    if (node.type === 'text') {
      sink.push(node.text ?? '')
      return
    }
    if (node.type === 'hardBreak') {
      sink.push('\n')
      return
    }
    if (node.type === 'wikilink') {
      sink.push(String(node.attrs?.label ?? ''))
      return
    }
    if (node.type === 'emoji') {
      sink.push(String(node.attrs?.name ? `:${node.attrs.name}:` : ''))
      return
    }
    const children = node.content ?? []
    const isTextBlock = children.length > 0 && children.every((c) => INLINE_TYPES.has(c.type ?? ''))
    if (isTextBlock) {
      const line: string[] = []
      for (const c of children) walk(c, line)
      blocks.push(line.join(''))
      return
    }
    for (const c of children) walk(c, sink)
  }
  walk(doc, blocks)
  return blocks
    .map((b) => b.replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean)
    .join('\n')
}

export function excerptOf(text: string, length = NOTE_EXCERPT_LENGTH): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  if (flat.length <= length) return flat
  const cut = flat.slice(0, length)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > length * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`
}

export function wordCount(text: string): number {
  const words = text.trim().match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu)
  return words ? words.length : 0
}
