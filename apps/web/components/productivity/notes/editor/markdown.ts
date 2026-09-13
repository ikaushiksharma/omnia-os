import type { DocNode } from '@repo/core'
import type { Editor } from '@tiptap/core'

/** The note as Markdown, with its title as the top heading. Wikilinks export as [[Title]]. */
export function noteToMarkdown(editor: Editor, title: string): string {
  const body = editor.getMarkdown().trim()
  return `# ${title}\n\n${body}\n`
}

export function downloadText(filename: string, text: string, type = 'text/markdown') {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function safeFilename(title: string): string {
  return `${
    title
      .replace(/[\\/:*?"<>|]+/g, ' ')
      .trim()
      .slice(0, 80) || 'note'
  }.md`
}

/** ```calc fences come back as code blocks; turn them into live calc blocks. */
function reviveCalc(node: DocNode): DocNode {
  if (node.type === 'codeBlock' && node.attrs?.language === 'calc') {
    return { type: 'calcBlock', content: node.content }
  }
  return node.content ? { ...node, content: node.content.map(reviveCalc) } : node
}

/** Parses Markdown and appends it at the end of the note (normal autosave picks it up). */
export function importMarkdown(editor: Editor, markdown: string) {
  const parsed = editor.markdown?.parse(markdown) as DocNode | undefined
  if (!parsed?.content?.length) return false
  const content = reviveCalc(parsed).content ?? []
  editor.chain().focus('end').insertContentAt(editor.state.doc.content.size, content).run()
  return true
}
