'use client'

import { type Note, notesApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from '@repo/ui/components/sheet'
import { Skeleton } from '@repo/ui/components/skeleton'
import { ErrorState } from '@repo/ui/components/state'
import { cn } from '@repo/ui/lib/utils'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { History, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { NoteEditor } from './editor/note-editor'
import { formatFullDate } from './note-format'
import { noteKeys } from './notes-keys'
import { noteError, patchSummaries, toSummary } from './use-note-actions'

const NOOP_BRIDGE = {
  searchNotes: async () => [],
  createNote: async () => null,
  openNote: () => {}
}
const NO_REFS = new Map()

/** Snapshots taken at the start of each editing session; restoring snapshots the current text first. */
export function VersionHistorySheet({
  note,
  open,
  onOpenChange,
  beforeRestore
}: {
  note: Note
  open: boolean
  onOpenChange: (open: boolean) => void
  beforeRestore: () => Promise<void>
}) {
  const qc = useQueryClient()
  const [selected, setSelected] = useState<number | null>(null)
  const versions = useQuery({
    queryKey: noteKeys.versions(note.id),
    queryFn: () => notesApi.versions(note.id),
    enabled: open
  })
  const preview = useQuery({
    queryKey: [...noteKeys.versions(note.id), selected],
    queryFn: () => notesApi.version(note.id, selected!),
    enabled: open && selected !== null
  })
  const restore = useMutation({
    mutationFn: async (version: number) => {
      await beforeRestore()
      return notesApi.restoreVersion(note.id, version)
    },
    onSuccess: (restored: Note) => {
      qc.setQueryData(noteKeys.detail(note.id), restored)
      patchSummaries(qc, note.id, toSummary(restored))
      void qc.invalidateQueries({ queryKey: noteKeys.versions(note.id) })
      toast.success('Version restored. The previous text was kept in history')
      onOpenChange(false)
    },
    onError: (err) => toast.error(noteError(err, 'Could not restore that version'))
  })

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 bg-background sm:max-w-2xl">
        <SheetHeader className="border-b">
          <SheetTitle className="flex items-center gap-2">
            <History className="size-4" /> Version history
          </SheetTitle>
          <SheetDescription>
            A snapshot is kept when you start editing after a break, or rename the note.
          </SheetDescription>
        </SheetHeader>
        <div className="grid min-h-0 flex-1 sm:grid-cols-[13rem_1fr]">
          <ul className="max-h-48 overflow-y-auto border-b bg-surface-sunken p-2 sm:max-h-none sm:border-r sm:border-b-0">
            {versions.isPending && <Skeleton className="h-24 rounded-lg" />}
            {versions.isError && (
              <li>
                <ErrorState
                  compact
                  title="Couldn't load versions"
                  description={null}
                  onRetry={() => versions.refetch()}
                />
              </li>
            )}
            {versions.data?.length === 0 && (
              <li className="p-3 text-sm text-muted-foreground">No earlier versions yet.</li>
            )}
            {versions.data?.map((v) => (
              <li key={v.version}>
                <button
                  type="button"
                  onClick={() => setSelected(v.version)}
                  aria-pressed={selected === v.version}
                  className={cn(
                    'grid w-full rounded-lg px-3 py-2 text-left text-sm outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring',
                    selected === v.version && 'bg-card shadow-xs ring-1 ring-border'
                  )}
                >
                  <span className="truncate font-medium">{v.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {formatFullDate(v.createdAt)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="min-h-0 overflow-y-auto p-4">
            {selected === null ? (
              <p className="text-sm text-muted-foreground">Pick a version to preview it.</p>
            ) : preview.isPending ? (
              <Skeleton className="h-64 rounded-lg" />
            ) : preview.isError ? (
              <ErrorState
                compact
                title="Couldn't load this version"
                onRetry={() => preview.refetch()}
              />
            ) : preview.data ? (
              <div className="grid gap-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="truncate font-semibold">{preview.data.title}</h3>
                  <Button
                    size="sm"
                    onClick={() => restore.mutate(preview.data.version)}
                    disabled={restore.isPending}
                  >
                    <RotateCcw /> Restore this version
                  </Button>
                </div>
                <div className="rounded-xl border bg-card p-4">
                  <NoteEditor
                    key={preview.data.version}
                    initialContent={preview.data.content}
                    editable={false}
                    autofocus={false}
                    bridge={NOOP_BRIDGE}
                    refs={NO_REFS}
                    onReady={() => {}}
                    onChange={() => {}}
                    onSave={() => {}}
                  />
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
