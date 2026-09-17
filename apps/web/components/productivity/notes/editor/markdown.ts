import type { NoteEditorHandle } from './handle'

/** The note as Markdown, with its title as the top heading. Wikilinks export as [[Title]]. */
export function noteToMarkdown(handle: NoteEditorHandle, title: string): string {
  return `# ${title}\n\n${handle.getMarkdown().trim()}\n`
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

/** Parses Markdown and appends it at the end of the note (normal autosave picks it up). */
export function importMarkdown(handle: NoteEditorHandle, markdown: string): boolean {
  return handle.appendMarkdown(markdown)
}
