/** A picker row: an existing note, or "create a note called …". */
export type WikilinkItem =
  | { kind: 'note'; noteId: number; label: string; excerpt?: string }
  | { kind: 'create'; label: string }

/** Everything the editor needs from the page. Held in a ref so plugins are never rebuilt. */
export interface EditorBridge {
  searchNotes(query: string): Promise<WikilinkItem[]>
  createNote(title: string): Promise<{ noteId: number; label: string } | null>
  openNote(noteId: number, newTab: boolean): void
}
