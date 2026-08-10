'use client'

import type { Note } from '@repo/api-client'
import { ApiError, notesApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Card } from '@repo/ui/components/card'
import { Input } from '@repo/ui/components/input'
import { Skeleton } from '@repo/ui/components/skeleton'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import React, { useCallback, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { NoteGraph } from './note-graph'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

const TagPill = React.memo(function TagPill({ tag }: { tag: string }) {
  return (
    <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
      {tag}
    </span>
  )
})

// ─── Skeletons ────────────────────────────────────────────────────────────────

const NoteSkeletons = React.memo(function NoteSkeletons() {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {['a', 'b', 'c', 'd'].map((k) => (
        <div key={k} className="flex flex-col gap-2 rounded-xl border p-4">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-3 w-full" />
        </div>
      ))}
    </div>
  )
})

// ─── Note card ────────────────────────────────────────────────────────────────

const NoteCard = React.memo(function NoteCard({
  note,
  onOpen,
  onDelete,
  isDeleting
}: {
  note: Note
  onOpen: (id: number) => void
  onDelete: (id: number) => void
  isDeleting: boolean
}) {
  return (
    <Card
      className="group flex cursor-pointer flex-col gap-3 p-4 transition-shadow hover:shadow-md"
      onClick={() => onOpen(note.id)}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="line-clamp-1 font-semibold leading-tight">{note.title}</h3>
        <Button
          size="sm"
          variant="ghost"
          disabled={isDeleting}
          className="h-7 shrink-0 px-2 text-xs text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:text-destructive"
          onClick={(e) => {
            e.stopPropagation()
            onDelete(note.id)
          }}
        >
          Delete
        </Button>
      </div>

      {note?.tags?.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {note.tags.map((t) => (
            <TagPill key={t} tag={t} />
          ))}
        </div>
      )}

      <p className="text-xs text-muted-foreground">Updated {formatDate(note.updatedAt)}</p>
    </Card>
  )
})

// ─── Create note dialog (inline) ─────────────────────────────────────────────

function CreateNoteForm({ onCreated }: { onCreated: (id: number) => void }) {
  const queryClient = useQueryClient()
  const [title, setTitle] = useState('')
  const [tags, setTags] = useState('')
  const [open, setOpen] = useState(false)

  const { mutate, isPending } = useMutation({
    mutationFn: notesApi.create,
    onSuccess: (note) => {
      queryClient.setQueryData<Note[]>(['notes'], (prev = []) => [note, ...prev])
      toast.success(`"${note.title}" created`)
      setTitle('')
      setTags('')
      setOpen(false)
      onCreated(note.id)
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Failed to create note')
    }
  })

  if (!open) {
    return (
      <Button id="new-note-btn" onClick={() => setOpen(true)}>
        + New Note
      </Button>
    )
  }

  return (
    <form
      className="flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm"
      onSubmit={(e) => {
        e.preventDefault()
        const trimmed = title.trim()
        if (!trimmed) return
        mutate({
          title: trimmed,
          content: {},
          tags: tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        })
      }}
    >
      <Input
        id="new-note-title"
        placeholder="Note title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <Input
        id="new-note-tags"
        placeholder="Tags (comma separated, optional)"
        value={tags}
        onChange={(e) => setTags(e.target.value)}
      />
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setOpen(false)}
          disabled={isPending}
        >
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={isPending || !title.trim()}>
          {isPending ? 'Creating…' : 'Create'}
        </Button>
      </div>
    </form>
  )
}

// ─── View ─────────────────────────────────────────────────────────────────────

export function NotesView() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [graphView, setGraphView] = useState(false)

  const { data: notes = [], isLoading } = useQuery({
    queryKey: ['notes'],
    queryFn: notesApi.getAll
  })

  const deleteMutation = useMutation({
    mutationFn: notesApi.remove,
    onSuccess: (deleted) => {
      queryClient.setQueryData<Note[]>(['notes'], (prev = []) =>
        prev.filter((n) => n.id !== deleted.id)
      )
      toast.success(`"${deleted.title}" deleted`)
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Failed to delete note')
    }
  })

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return notes
    return notes.filter(
      (n) => n.title.toLowerCase().includes(q) || n.tags.some((t) => t.toLowerCase().includes(q))
    )
  }, [notes, search])

  const handleOpen = useCallback((id: number) => router.push(`/productivity/notes/${id}`), [router])

  const handleDelete = useCallback((id: number) => deleteMutation.mutate(id), [deleteMutation])

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-1">
        <h2 className="text-2xl font-bold tracking-tight">Notes</h2>
        <p className="text-sm text-muted-foreground">
          Capture ideas, plans, and anything worth remembering.
        </p>
      </div>

      {/* Toolbar */}
      <div className="mb-6 flex flex-col gap-3">
        <div className="flex gap-2">
          <Input
            id="notes-search"
            placeholder="Search by title or tag…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1"
          />
          <Button
            variant={graphView ? 'default' : 'outline'}
            size="sm"
            onClick={() => setGraphView((v) => !v)}
            className="shrink-0"
          >
            {graphView ? 'List View' : 'Graph View'}
          </Button>
        </div>
        {!graphView && (
          <CreateNoteForm onCreated={(id) => router.push(`/productivity/notes/${id}`)} />
        )}
      </div>

      {/* Content */}
      {graphView ? (
        <NoteGraph />
      ) : isLoading ? (
        <NoteSkeletons />
      ) : filtered.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">
          {search ? 'No notes match your search.' : 'No notes yet. Create your first one above.'}
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              onOpen={handleOpen}
              onDelete={handleDelete}
              isDeleting={deleteMutation.isPending && deleteMutation.variables === note.id}
            />
          ))}
        </div>
      )}
    </div>
  )
}
