import { FileText } from 'lucide-react'
import { NewNoteButton } from '@/components/productivity/notes/new-note-button'

/** Shown beside the list on wider screens when no note is open. */
export default function NotesIndexPage() {
  return (
    <div className="grid h-full place-items-center p-8 text-center">
      <div className="grid max-w-sm justify-items-center gap-4">
        <FileText className="size-10 text-muted-foreground/40" aria-hidden />
        <div>
          <p className="font-medium">Pick a note, or start a new one</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Type <kbd className="rounded border px-1 font-mono text-xs">/</kbd> in a note for
            blocks, <kbd className="rounded border px-1 font-mono text-xs">[[</kbd> to link another
            note.
          </p>
        </div>
        <NewNoteButton size="default" />
      </div>
    </div>
  )
}
