'use client'

import { ApiError, type Note, type NotePage, notesApi } from '@repo/api-client'
import { excerptOf, extractWikilinkIds, scoreMatch } from '@repo/core'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@repo/ui/components/alert-dialog'
import { Button } from '@repo/ui/components/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger
} from '@repo/ui/components/dropdown-menu'
import { Skeleton } from '@repo/ui/components/skeleton'
import { EmptyState, ErrorState } from '@repo/ui/components/state'
import { cn } from '@repo/ui/lib/utils'
import { type InfiniteData, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
  ArrowLeft,
  ClipboardCopy,
  Copy,
  Download,
  FileQuestion,
  FileUp,
  Folder,
  FolderInput,
  History,
  Link2,
  MoreHorizontal,
  Pin,
  PinOff,
  Printer,
  Trash2
} from 'lucide-react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import type { EditorBridge, WikilinkItem } from './editor/bridge'
import type { NoteEditorHandle } from './editor/handle'
import { downloadText, importMarkdown, noteToMarkdown, safeFilename } from './editor/markdown'
import { NoteEditor } from './editor/note-editor'
import { useNoteAutosave } from './hooks/use-note-autosave'
import { formatFullDate, formatNoteDate } from './note-format'
import { noteKeys } from './notes-keys'
import { SaveStatusPill } from './save-status'
import { TagInput } from './tag-input'
import { useDuplicateNote, useMoveNote, useNoteLifecycle, useTogglePin } from './use-note-actions'
import { useBacklinks, useNote, useNoteFolders, useNoteRefs } from './use-notes-queries'
import { useNotesView } from './use-notes-view'
import { VersionHistorySheet } from './version-history-sheet'

function Banner({
  tone,
  children
}: {
  tone: 'warn' | 'info' | 'danger'
  children: React.ReactNode
}) {
  return (
    <div
      role={tone === 'info' ? 'status' : 'alert'}
      className={cn(
        'mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border px-3 py-2.5 text-sm',
        tone === 'danger' &&
          'border-[var(--viz-critical)]/40 bg-[color-mix(in_srgb,var(--viz-critical)_10%,transparent)]',
        tone === 'warn' &&
          'border-[var(--viz-warning)]/40 bg-[color-mix(in_srgb,var(--viz-warning)_12%,transparent)]',
        tone === 'info' && 'border-border bg-surface-sunken'
      )}
    >
      {children}
    </div>
  )
}

/** Grows with its content so long titles wrap instead of scrolling sideways. */
function TitleField({
  value,
  onChange,
  onEnter,
  disabled,
  autoFocus,
  inputRef
}: {
  value: string
  onChange: (v: string) => void
  onEnter: () => void
  disabled: boolean
  autoFocus: boolean
  inputRef: React.RefObject<HTMLTextAreaElement | null>
}) {
  // Re-measure whenever the text changes.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `value` is the trigger
  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [value, inputRef])
  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [autoFocus, inputRef])
  return (
    <textarea
      ref={inputRef}
      value={value}
      rows={1}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value.replace(/\n/g, ' '))}
      onKeyDown={(e) => {
        if (
          e.key === 'Enter' ||
          (e.key === 'ArrowDown' && e.currentTarget.selectionStart === value.length)
        ) {
          e.preventDefault()
          onEnter()
        }
      }}
      placeholder="Untitled"
      aria-label="Note title"
      maxLength={200}
      className="w-full resize-none overflow-hidden bg-transparent font-semibold text-2xl leading-tight tracking-[-0.02em] outline-none placeholder:text-muted-foreground/60 disabled:opacity-80 sm:text-[2rem]"
    />
  )
}

function LoadedNote({ note, isNew }: { note: Note; isNew: boolean }) {
  const router = useRouter()
  const qc = useQueryClient()
  const { noteHref, search } = useNotesView()
  const autosave = useNoteAutosave(note)
  const editorRef = useRef<NoteEditorHandle | null>(null)
  const titleRef = useRef<HTMLTextAreaElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  const folders = useNoteFolders()
  const backlinks = useBacklinks(note.id)
  const linkedIds = useMemo(() => extractWikilinkIds(note.content), [note.content])
  const refsQuery = useNoteRefs(linkedIds)
  const refs = useMemo(
    () => new Map((refsQuery.data ?? []).map((r) => [r.id, r])),
    [refsQuery.data]
  )
  const pin = useTogglePin()
  const move = useMoveNote()
  const duplicate = useDuplicateNote()
  const lifecycle = useNoteLifecycle()
  const trashed = note.deletedAt !== null
  const folderName = folders.data?.find((f) => f.id === note.folderId)?.name

  const bindEditor = useCallback(
    (ed: NoteEditorHandle | null) => {
      editorRef.current = ed
      autosave.bindEditor(ed)
    },
    [autosave.bindEditor]
  )

  // The editor reaches the rest of the app through this bridge (see buildExtensions).
  const bridge: EditorBridge = useMemo(
    () => ({
      async searchNotes(query) {
        const q = query.trim()
        let items: WikilinkItem[]
        if (q) {
          const hits = await notesApi.search(q, 12).catch(() => [])
          // Linking is about titles: title matches first (fuzzy), then notes that only mention it.
          items = hits
            .filter((h) => h.id !== note.id)
            .map((h, i) => ({ h, i, score: scoreMatch(q, h.title) }))
            .sort((a, b) => (b.score ?? -Infinity) - (a.score ?? -Infinity) || a.i - b.i)
            .slice(0, 8)
            .map(({ h }) => ({ kind: 'note', noteId: h.id, label: h.title }))
        } else {
          // Recently edited notes from whatever lists are cached.
          const cached = qc.getQueriesData<InfiniteData<NotePage>>({ queryKey: noteKeys.lists })
          const seen = new Map<number, WikilinkItem>()
          for (const [, data] of cached) {
            for (const n of data?.pages.flatMap((p) => p.items) ?? []) {
              if (n.id !== note.id && !n.deletedAt && !seen.has(n.id)) {
                seen.set(n.id, {
                  kind: 'note',
                  noteId: n.id,
                  label: n.title,
                  excerpt: excerptOf(n.excerpt, 60)
                })
              }
            }
          }
          items = [...seen.values()].slice(0, 8)
        }
        const exact = items.some((i) => i.label.toLowerCase() === q.toLowerCase())
        if (q && !exact) items.push({ kind: 'create', label: q })
        return items
      },
      async createNote(title) {
        try {
          const created = await notesApi.create({ title })
          void qc.invalidateQueries({ queryKey: noteKeys.lists })
          void qc.invalidateQueries({ queryKey: noteKeys.counts })
          toast.success(`Created “${created.title}”`)
          return { noteId: created.id, label: created.title }
        } catch {
          toast.error('Could not create that note')
          return null
        }
      },
      openNote(noteId, newTab) {
        const href = `/productivity/notes/${noteId}${search ? `?${search}` : ''}`
        if (newTab) window.open(href, '_blank', 'noopener')
        else router.push(href)
      }
    }),
    [note.id, qc, router, search]
  )

  const copyMarkdown = async () => {
    if (!editorRef.current) return
    await navigator.clipboard.writeText(noteToMarkdown(editorRef.current, autosave.title))
    toast.success('Copied as Markdown')
  }

  return (
    <article className="mx-auto w-full max-w-[calc(70ch+4rem)] px-4 pt-4 pb-16 sm:px-8 sm:pt-8">
      <div className="mb-6 flex items-center gap-2">
        <Button asChild variant="ghost" size="icon" className="size-9 md:hidden">
          <Link
            href={`/productivity/notes${search ? `?${search}` : ''}`}
            aria-label="Back to notes"
          >
            <ArrowLeft />
          </Link>
        </Button>
        <span className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
          <Folder className="size-3.5 shrink-0" aria-hidden />
          <span className="truncate">{folderName ?? 'Unfiled'}</span>
        </span>
        <span className="ml-auto" />
        <SaveStatusPill
          status={autosave.status}
          lastSavedAt={autosave.lastSavedAt}
          error={autosave.error}
          onRetry={() => void autosave.flush()}
        />
        {!trashed && (
          <Button
            variant="ghost"
            size="icon"
            className="size-9"
            aria-label={note.isPinned ? 'Unpin' : 'Pin'}
            aria-pressed={note.isPinned}
            onClick={() => pin.mutate({ id: note.id, isPinned: !note.isPinned })}
          >
            {note.isPinned ? <PinOff /> : <Pin />}
          </Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="size-9" aria-label="Note actions">
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            {!trashed && (
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <FolderInput /> Move to
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  <DropdownMenuItem onSelect={() => move.mutate({ id: note.id, folderId: null })}>
                    Unfiled
                  </DropdownMenuItem>
                  {folders.data?.map((f) => (
                    <DropdownMenuItem
                      key={f.id}
                      onSelect={() => move.mutate({ id: note.id, folderId: f.id })}
                    >
                      {f.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            )}
            <DropdownMenuItem onSelect={() => setHistoryOpen(true)}>
              <History /> Version history
            </DropdownMenuItem>
            {!trashed && (
              <DropdownMenuItem onSelect={() => duplicate.mutate(note.id)}>
                <Copy /> Duplicate
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              onSelect={() =>
                void navigator.clipboard
                  .writeText(`${window.location.origin}/productivity/notes/${note.id}`)
                  .then(() => toast.success('Link copied'))
              }
            >
              <Link2 /> Copy link
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => void copyMarkdown()}>
              <ClipboardCopy /> Copy as Markdown
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() =>
                editorRef.current &&
                downloadText(
                  safeFilename(autosave.title),
                  noteToMarkdown(editorRef.current, autosave.title)
                )
              }
            >
              <Download /> Download .md
            </DropdownMenuItem>
            {!trashed && (
              <DropdownMenuItem onSelect={() => fileRef.current?.click()}>
                <FileUp /> Import Markdown…
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onSelect={() => window.print()}>
              <Printer /> Print
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {!trashed &&
              (note.archivedAt ? (
                <DropdownMenuItem onSelect={() => lifecycle.unarchive.mutate(note.id)}>
                  <ArchiveRestore /> Unarchive
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onSelect={() => lifecycle.archive.mutate(note)}>
                  <Archive /> Archive
                </DropdownMenuItem>
              ))}
            {!trashed && (
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => lifecycle.trash.mutate({ id: note.id, title: autosave.title })}
              >
                <Trash2 /> Move to trash
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {autosave.staleDraft && (
        <Banner tone="warn">
          <AlertTriangle className="size-4 shrink-0" aria-hidden />
          <span className="flex-1">
            You have unsaved changes from{' '}
            {formatFullDate(new Date(autosave.staleDraft.savedAt).toISOString())}, but this note has
            changed since.
          </span>
          <Button size="sm" variant="outline" onClick={() => autosave.resolveStaleDraft('discard')}>
            Discard them
          </Button>
          <Button size="sm" onClick={() => autosave.resolveStaleDraft('restore')}>
            Restore mine
          </Button>
        </Banner>
      )}
      {autosave.status === 'conflict' && (
        <Banner tone="danger">
          <AlertTriangle className="size-4 shrink-0" aria-hidden />
          <span className="flex-1">
            This note was changed in another tab or device
            {autosave.conflict ? ` (${formatNoteDate(autosave.conflict.updatedAt)})` : ''}. Your
            edits are paused. Nothing is lost.
          </span>
          <Button size="sm" variant="outline" onClick={() => autosave.resolveConflict('reload')}>
            Load theirs
          </Button>
          <Button size="sm" onClick={() => autosave.resolveConflict('overwrite')}>
            Keep mine
          </Button>
        </Banner>
      )}
      {trashed && (
        <Banner tone="info">
          <Trash2 className="size-4 shrink-0" aria-hidden />
          <span className="flex-1">This note is in the trash and is read-only.</span>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="sm" variant="outline">
                Delete forever
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this note forever?</AlertDialogTitle>
                <AlertDialogDescription>This can't be undone.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  onClick={() =>
                    lifecycle.purge.mutate(note.id, {
                      onSuccess: () => router.push('/productivity/notes?view=trash')
                    })
                  }
                >
                  Delete forever
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <Button size="sm" onClick={() => lifecycle.restore.mutate(note.id)}>
            Restore
          </Button>
        </Banner>
      )}
      {note.archivedAt && !trashed && (
        <Banner tone="info">
          <Archive className="size-4 shrink-0" aria-hidden />
          <span className="flex-1">Archived. Hidden from your notes list.</span>
          <Button size="sm" variant="outline" onClick={() => lifecycle.unarchive.mutate(note.id)}>
            Unarchive
          </Button>
        </Banner>
      )}

      <TitleField
        value={autosave.title}
        onChange={autosave.setTitle}
        onEnter={() => {
          editorRef.current?.focusStart()
        }}
        disabled={trashed}
        autoFocus={isNew}
        inputRef={titleRef}
      />
      <div className="mt-2 mb-5">
        <TagInput value={autosave.tags} onChange={autosave.setTags} disabled={trashed} />
      </div>

      <NoteEditor
        initialContent={note.content}
        editable={!trashed}
        autofocus={false}
        bridge={bridge}
        refs={refs}
        onReady={bindEditor}
        onChange={autosave.markContentDirty}
        onSave={() => void autosave.flush()}
        onExitTop={() => titleRef.current?.focus()}
      />

      <footer className="mt-10 grid gap-4 border-t pt-4 text-xs text-muted-foreground">
        <p className="tabular-nums">
          {note.wordCount.toLocaleString()} word{note.wordCount === 1 ? '' : 's'} · Edited{' '}
          {formatFullDate(note.updatedAt)} · Created {formatFullDate(note.createdAt)}
        </p>
        {(backlinks.data?.length ?? 0) > 0 && (
          <section aria-labelledby="backlinks-heading" className="grid gap-2">
            <h2 id="backlinks-heading" className="font-semibold text-foreground text-sm">
              Linked from {backlinks.data?.length} note{backlinks.data?.length === 1 ? '' : 's'}
            </h2>
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {backlinks.data?.map((b) => (
                <li key={b.id}>
                  <Link
                    href={noteHref(b.id)}
                    className="grid rounded-lg border bg-card px-3 py-2 transition-colors hover:bg-muted"
                  >
                    <span className="truncate font-medium text-foreground text-sm">{b.title}</span>
                    <span className="line-clamp-2">{b.excerpt}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </footer>

      <input
        ref={fileRef}
        type="file"
        accept=".md,.markdown,text/markdown,text/plain"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (!file || !editorRef.current) return
          const ok = importMarkdown(editorRef.current, await file.text())
          toast[ok ? 'success' : 'error'](
            ok ? `Imported ${file.name}` : 'That file had nothing to import'
          )
        }}
      />
      <VersionHistorySheet
        note={note}
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        beforeRestore={autosave.flush}
      />
    </article>
  )
}

export function NoteEditorPage({ noteId }: { noteId: number }) {
  const q = useNote(noteId)
  const params = useSearchParams()
  const isNew = params.get('new') === '1'

  if (
    !Number.isInteger(noteId) ||
    noteId <= 0 ||
    (q.isError && q.error instanceof ApiError && q.error.statusCode === 404)
  ) {
    return (
      <div className="grid h-full place-items-center p-8">
        <EmptyState
          icon={FileQuestion}
          title="This note doesn't exist"
          description="It may have been deleted from the trash."
          action={
            <Button asChild variant="outline" size="sm">
              <Link href="/productivity/notes">Back to notes</Link>
            </Button>
          }
        />
      </div>
    )
  }
  if (q.isError) {
    return (
      <div className="grid h-full place-items-center p-8">
        <ErrorState title="Couldn't load this note" onRetry={() => q.refetch()} />
      </div>
    )
  }
  if (!q.data) {
    return (
      <div
        className="mx-auto grid w-full max-w-[calc(70ch+4rem)] gap-4 px-4 pt-8 sm:px-8"
        role="status"
        aria-busy
      >
        <span className="sr-only">Loading note</span>
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }
  // Keyed by id: switching notes gets a fresh editor and a fresh autosave pipeline.
  return <LoadedNote key={q.data.id} note={q.data} isNew={isNew} />
}
