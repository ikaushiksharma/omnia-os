'use client'

import type { NoteSummary } from '@repo/api-client'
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
  DropdownMenuTrigger
} from '@repo/ui/components/dropdown-menu'
import { Input } from '@repo/ui/components/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@repo/ui/components/select'
import { Skeleton } from '@repo/ui/components/skeleton'
import { EmptyState, ErrorState } from '@repo/ui/components/state'
import { cn } from '@repo/ui/lib/utils'
import { useVirtualizer } from '@tanstack/react-virtual'
import {
  Archive,
  ArchiveRestore,
  CheckSquare,
  FileText,
  FolderInput,
  Menu,
  Pin,
  Search,
  Trash2,
  X
} from 'lucide-react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { NewNoteButton } from './new-note-button'
import { formatNoteDate, Snippet } from './note-format'
import { useBulkNotes, useNoteLifecycle } from './use-note-actions'
import { useNoteCounts, useNoteFolders, useNoteSearch, useNotesList } from './use-notes-queries'
import { useNotesView } from './use-notes-view'

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

/** Arrow keys move between rows (each row is a link, so Enter opens it). */
function onListKeyDown(e: React.KeyboardEvent<HTMLElement>) {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'j' && e.key !== 'k') return
  if ((e.target as HTMLElement).tagName === 'INPUT') return
  const rows = [...e.currentTarget.querySelectorAll<HTMLElement>('[data-note-row]')]
  const i = rows.indexOf(document.activeElement as HTMLElement)
  const next = e.key === 'ArrowDown' || e.key === 'j' ? i + 1 : i - 1
  if (rows[next]) {
    e.preventDefault()
    rows[next].focus()
  }
}

function NoteRow({
  note,
  href,
  active,
  selecting,
  selected,
  onToggle,
  snippet
}: {
  note: Pick<NoteSummary, 'id' | 'title' | 'tags' | 'updatedAt'> &
    Partial<Pick<NoteSummary, 'excerpt' | 'isPinned' | 'dailyDate'>>
  href: string
  active: boolean
  selecting: boolean
  selected: boolean
  onToggle: () => void
  snippet?: string
}) {
  return (
    <div
      className={cn(
        'group relative flex items-start gap-2 rounded-xl border px-3 py-2.5 transition-colors',
        active ? 'border-border bg-muted' : 'border-transparent hover:bg-muted/60'
      )}
    >
      {selecting && (
        <input
          type="checkbox"
          checked={selected}
          onChange={onToggle}
          aria-label={`Select ${note.title}`}
          className="mt-1 size-4 shrink-0 accent-[var(--primary)]"
        />
      )}
      <Link
        href={href}
        data-note-row=""
        aria-current={active ? 'page' : undefined}
        onClick={(e) => {
          if (selecting) {
            e.preventDefault()
            onToggle()
          }
        }}
        className="grid min-w-0 flex-1 gap-0.5 rounded-md outline-none after:absolute after:inset-0 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex items-center gap-1.5">
          {note.isPinned && (
            <Pin className="size-3 shrink-0 fill-current text-primary" aria-label="Pinned" />
          )}
          <span className="truncate font-medium text-sm">{note.title}</span>
          <span className="ml-auto shrink-0 pl-2 text-xs text-muted-foreground tabular-nums">
            {formatNoteDate(note.updatedAt)}
          </span>
        </span>
        <span className="line-clamp-2 text-xs text-muted-foreground">
          {snippet ? (
            <Snippet text={snippet} />
          ) : (
            note.excerpt || <span className="italic opacity-70">Empty note</span>
          )}
        </span>
        {note.tags.length > 0 && (
          <span className="flex flex-wrap gap-1 pt-0.5">
            {note.tags.slice(0, 3).map((t) => (
              <span
                key={t}
                className="rounded-md bg-muted px-1.5 py-px text-xs text-muted-foreground"
              >
                #{t}
              </span>
            ))}
            {note.tags.length > 3 && (
              <span className="text-xs text-muted-foreground">+{note.tags.length - 3}</span>
            )}
          </span>
        )}
      </Link>
    </div>
  )
}

function ListSkeleton() {
  return (
    <div className="grid gap-2 p-2" role="status" aria-busy>
      <span className="sr-only">Loading notes</span>
      {Array.from({ length: 6 }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: static placeholders
        <Skeleton key={i} className="h-[72px] rounded-xl" />
      ))}
    </div>
  )
}

export function NotesList({ onOpenSidebar }: { onOpenSidebar: () => void }) {
  const { view, listParams, setView, noteHref } = useNotesView()
  const params = useParams<{ noteId?: string }>()
  const activeId = params.noteId ? Number(params.noteId) : null
  const [query, setQuery] = useState(view.q)
  const debounced = useDebounced(query, 250)
  const list = useNotesList(listParams)
  const search = useNoteSearch(view.kind === 'trash' ? '' : debounced)
  const counts = useNoteCounts()
  const folders = useNoteFolders()
  const lifecycle = useNoteLifecycle()
  const bulk = useBulkNotes()
  const [selecting, setSelecting] = useState(false)
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const scrollRef = useRef<HTMLDivElement>(null)

  // biome-ignore lint/correctness/useExhaustiveDependencies: sync URL from the debounced input only
  useEffect(() => {
    if (debounced !== view.q) setView({ q: debounced })
  }, [debounced])
  // Switching lists clears any selection.
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset on list change
  useEffect(() => {
    setSelected(new Set())
    setSelecting(false)
  }, [listParams])

  const items = useMemo(() => list.data?.pages.flatMap((p) => p.items) ?? [], [list.data])
  const searching = debounced.trim().length > 0 && view.kind !== 'trash'
  const rows = searching ? (search.data ?? []) : items

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 84,
    overscan: 8
  })
  const virtualItems = virtualizer.getVirtualItems()
  const lastIndex = virtualItems.at(-1)?.index ?? 0
  useEffect(() => {
    if (
      !searching &&
      list.hasNextPage &&
      !list.isFetchingNextPage &&
      lastIndex >= items.length - 10
    )
      void list.fetchNextPage()
  }, [lastIndex, items.length, searching, list])

  const folderName =
    view.folderId === 'none' ? 'Unfiled' : folders.data?.find((f) => f.id === view.folderId)?.name
  const title =
    view.kind === 'pinned'
      ? 'Pinned'
      : view.kind === 'daily'
        ? 'Daily notes'
        : view.kind === 'archived'
          ? 'Archive'
          : view.kind === 'trash'
            ? 'Trash'
            : view.tag
              ? `#${view.tag}`
              : (folderName ?? 'All notes')

  const toggle = (id: number) =>
    setSelected((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  const ids = [...selected]
  const runBulk = (action: Parameters<typeof bulk.mutate>[0]['action'], folderId?: string | null) =>
    bulk.mutate(
      { ids, action, folderId },
      {
        onSuccess: () => {
          setSelected(new Set())
          setSelecting(false)
        }
      }
    )

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="grid gap-2 border-b p-3">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="size-9 lg:hidden"
            onClick={onOpenSidebar}
            aria-label="Show folders and views"
          >
            <Menu />
          </Button>
          <h1 className="min-w-0 flex-1 truncate font-semibold text-lg">{title}</h1>
          {view.kind !== 'trash' && view.kind !== 'archived' && (
            <NewNoteButton folderId={view.folderId} />
          )}
        </div>
        {view.kind !== 'trash' && (
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setQuery('')
                if (e.key === 'ArrowDown') {
                  e.preventDefault()
                  scrollRef.current?.querySelector<HTMLElement>('[data-note-row]')?.focus()
                }
              }}
              placeholder="Search all notes"
              aria-label="Search all notes"
              className="h-9 pr-8 pl-9"
            />
            {query && (
              <Button
                variant="ghost"
                size="icon-xs"
                onClick={() => setQuery('')}
                className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground"
                aria-label="Clear search"
              >
                <X />
              </Button>
            )}
          </div>
        )}
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span aria-live="polite">
            {searching
              ? `${search.data?.length ?? 0} result${search.data?.length === 1 ? '' : 's'}`
              : ''}
          </span>
          <div className="flex items-center gap-1">
            {!searching && (
              <Select
                value={view.sort}
                onValueChange={(v) => setView({ sort: v as typeof view.sort })}
              >
                <SelectTrigger
                  size="sm"
                  className="h-7 border-transparent bg-transparent text-xs"
                  aria-label="Sort notes"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="updatedAt">Last edited</SelectItem>
                  <SelectItem value="createdAt">Created</SelectItem>
                  <SelectItem value="title">Title</SelectItem>
                </SelectContent>
              </Select>
            )}
            <Button
              variant="ghost"
              size="sm"
              className={cn('h-7 px-2 text-xs', selecting && 'bg-muted text-foreground')}
              onClick={() => {
                setSelecting((s) => !s)
                setSelected(new Set())
              }}
              aria-pressed={selecting}
            >
              <CheckSquare /> Select
            </Button>
          </div>
        </div>
        {view.kind === 'trash' && (counts.data?.trashed ?? 0) > 0 && (
          <div className="flex items-center justify-between gap-2 rounded-lg bg-surface-sunken px-3 py-2 text-xs text-muted-foreground">
            <span>Notes here are deleted for good after 30 days.</span>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="sm" className="h-7 text-destructive">
                  Empty trash
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Empty the trash?</AlertDialogTitle>
                  <AlertDialogDescription>
                    {counts.data?.trashed} note(s) will be deleted forever. This can't be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    variant="destructive"
                    onClick={() => lifecycle.emptyTrash.mutate()}
                  >
                    Delete forever
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </header>

      {/* biome-ignore lint/a11y/noStaticElementInteractions: keyboard navigation for the rows inside */}
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto p-2" onKeyDown={onListKeyDown}>
        {(searching ? search.isPending : list.isPending) ? (
          <ListSkeleton />
        ) : searching && search.isError ? (
          <ErrorState
            compact
            title="Search failed"
            description="Couldn't search your notes. Try again."
            onRetry={() => search.refetch()}
          />
        ) : list.isError && !searching ? (
          <ErrorState compact title="Couldn't load notes" onRetry={() => list.refetch()} />
        ) : rows.length === 0 ? (
          searching ? (
            <EmptyState compact icon={Search} title={`No notes match "${debounced}"`} />
          ) : view.kind === 'trash' ? (
            <EmptyState compact icon={Trash2} title="The trash is empty" />
          ) : view.kind === 'archived' ? (
            <EmptyState
              compact
              icon={Archive}
              title="Nothing archived"
              description="Archive notes you want to keep but not see."
            />
          ) : view.kind === 'pinned' ? (
            <EmptyState
              compact
              icon={Pin}
              title="No pinned notes"
              description="Pin notes you open often. They stay at the top."
            />
          ) : view.kind === 'daily' ? (
            <EmptyState
              compact
              icon={FileText}
              title="No daily notes"
              description="Open today's note to start a daily journal."
            />
          ) : (
            <EmptyState
              compact
              icon={FileText}
              title="No notes here yet"
              action={<NewNoteButton folderId={view.folderId} />}
            />
          )
        ) : (
          <ul className="relative" style={{ height: virtualizer.getTotalSize() }}>
            {virtualItems.map((v) => {
              const row = rows[v.index]!
              const hit = 'snippet' in row ? row : null
              return (
                <li
                  key={row.id}
                  ref={virtualizer.measureElement}
                  data-index={v.index}
                  className="absolute inset-x-0 pb-1"
                  style={{ transform: `translateY(${v.start}px)` }}
                >
                  <NoteRow
                    note={row}
                    snippet={hit?.snippet}
                    href={noteHref(row.id)}
                    active={row.id === activeId}
                    selecting={selecting}
                    selected={selected.has(row.id)}
                    onToggle={() => toggle(row.id)}
                  />
                </li>
              )
            })}
          </ul>
        )}
        {list.isFetchingNextPage && (
          <p className="p-3 text-center text-xs text-muted-foreground">Loading more</p>
        )}
      </div>

      {selecting && selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-t bg-card p-2">
          <span className="px-1 text-xs text-muted-foreground">{selected.size} selected</span>
          {view.kind === 'trash' ? (
            <>
              <Button size="sm" variant="outline" onClick={() => runBulk('restore')}>
                <ArchiveRestore /> Restore
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button size="sm" variant="destructive">
                    <Trash2 /> Delete forever
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      Delete {selected.size} note{selected.size === 1 ? '' : 's'} forever?
                    </AlertDialogTitle>
                    <AlertDialogDescription>This can't be undone.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction variant="destructive" onClick={() => runBulk('purge')}>
                      Delete forever
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </>
          ) : (
            <>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="sm" variant="outline">
                    <FolderInput /> Move
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onSelect={() => runBulk('move', null)}>
                    Unfiled
                  </DropdownMenuItem>
                  {folders.data?.map((f) => (
                    <DropdownMenuItem key={f.id} onSelect={() => runBulk('move', f.id)}>
                      {f.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              {view.kind === 'archived' ? (
                <Button size="sm" variant="outline" onClick={() => runBulk('unarchive')}>
                  <ArchiveRestore /> Unarchive
                </Button>
              ) : (
                <Button size="sm" variant="outline" onClick={() => runBulk('archive')}>
                  <Archive /> Archive
                </Button>
              )}
              <Button size="sm" variant="outline" onClick={() => runBulk('trash')}>
                <Trash2 /> Trash
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
