import { EmptyState } from '@repo/ui/components/state'
import { FileText } from 'lucide-react'
import { NewNoteButton } from '@/components/productivity/notes/new-note-button'

/** Shown beside the list on wider screens when no note is open. */
export default function NotesIndexPage() {
  return (
    <div className="grid h-full place-items-center bg-background p-8">
      <EmptyState
        icon={FileText}
        title="Pick a note, or start a new one"
        description={
          <>
            Type <kbd className="rounded-md border bg-surface-sunken px-1 font-mono text-xs">/</kbd>{' '}
            in a note for blocks,{' '}
            <kbd className="rounded-md border bg-surface-sunken px-1 font-mono text-xs">[[</kbd> to
            link another note.
          </>
        }
        action={<NewNoteButton size="default" />}
      />
    </div>
  )
}
