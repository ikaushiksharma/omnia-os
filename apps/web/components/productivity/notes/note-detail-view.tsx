'use client'

import type { Note } from '@repo/api-client'
import { ApiError, notesApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Input } from '@repo/ui/components/input'
import { Skeleton } from '@repo/ui/components/skeleton'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import React, { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import NotesContentDisplay from '@/components/productivity/notes/content-display'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const TagPill = React.memo(function TagPill({
  tag,
  onRemove
}: {
  tag: string
  onRemove?: () => void
}) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
      {tag}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="ml-0.5 opacity-60 hover:opacity-100"
          aria-label={`Remove tag ${tag}`}
        >
          ×
        </button>
      )}
    </span>
  )
})

// ─── Skeleton ─────────────────────────────────────────────────────────────────

const NoteDetailSkeleton = React.memo(function NoteDetailSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-8 w-1/2" />
      <Skeleton className="h-4 w-1/4" />
      <div className="flex gap-2">
        <Skeleton className="h-5 w-16 rounded-full" />
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
      <Skeleton className="h-48 w-full rounded-xl" />
    </div>
  )
})

// ─── Wikilink helpers ─────────────────────────────────────────────────────────

function extractText(node: Record<string, unknown>): string {
  if (node.text && typeof node.text === 'string') return node.text
  if (Array.isArray(node.content)) {
    return (node.content as Record<string, unknown>[]).map(extractText).join(' ')
  }
  return ''
}

function extractNoteLinks(text: string): number[] {
  const matches = text.matchAll(/\[\[(\d+)\]\]/g)
  const ids = new Set<number>()
  for (const m of matches) {
    if (m[1] === undefined) continue
    const id = parseInt(m[1], 10)
    if (!Number.isNaN(id)) ids.add(id)
  }
  return Array.from(ids)
}

// ─── View ─────────────────────────────────────────────────────────────────────

export function NoteDetailView({ noteId }: { noteId: number }) {
  const router = useRouter()
  const queryClient = useQueryClient()

  // ── Fetch ───────────────────────────────────────────────────────────────
  const {
    data: note,
    isLoading,
    isError
  } = useQuery({
    queryKey: ['notes', noteId],
    queryFn: () => notesApi.getOne(noteId),
    // seed from the list cache if available
    initialData: () => queryClient.getQueryData<Note[]>(['notes'])?.find((n) => n.id === noteId)
  })

  // ── Local editing state ─────────────────────────────────────────────────
  const [title, setTitle] = useState('')
  const [tagInput, setTagInput] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    if (note) {
      setTitle(note.title)
      setTags(note.tags)
      setDirty(false)
    }
  }, [note])

  // ── Save mutation ───────────────────────────────────────────────────────
  const { mutate: save, isPending: isSaving } = useMutation({
    mutationFn: (dto: { title?: string; tags?: string[]; content?: Record<string, unknown> }) =>
      notesApi.update(noteId, dto),
    onSuccess: (updated) => {
      queryClient.setQueryData(['notes', noteId], updated)
      queryClient.setQueryData<Note[]>(['notes'], (prev = []) =>
        prev.map((n) => (n.id === updated.id ? updated : n))
      )
      setDirty(false)
      toast.success('Note saved')
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Failed to save note')
    }
  })

  // ── Sync links mutation ─────────────────────────────────────────────────
  const { mutate: syncLinks } = useMutation({
    mutationFn: (targetIds: number[]) => notesApi.syncLinks(noteId, targetIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['note-backlinks', noteId] })
    }
  })

  // ── Backlinks query ─────────────────────────────────────────────────────
  const { data: backlinks = [] } = useQuery({
    queryKey: ['note-backlinks', noteId],
    queryFn: () => notesApi.getBacklinks(noteId)
  })

  // ── Delete mutation ─────────────────────────────────────────────────────
  const { mutate: remove, isPending: isDeleting } = useMutation({
    mutationFn: () => notesApi.remove(noteId),
    onSuccess: () => {
      queryClient.setQueryData<Note[]>(['notes'], (prev = []) =>
        prev.filter((n) => n.id !== noteId)
      )
      toast.success('Note deleted')
      router.push('/productivity/notes')
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Failed to delete note')
    }
  })

  // ── Tag helpers ─────────────────────────────────────────────────────────
  const addTag = useCallback(() => {
    const t = tagInput.trim()
    if (!t || tags.includes(t)) {
      setTagInput('')
      return
    }
    const next = [...tags, t]
    setTags(next)
    setTagInput('')
    setDirty(true)
  }, [tagInput, tags])

  const removeTag = useCallback((tag: string) => {
    setTags((prev) => prev.filter((t) => t !== tag))
    setDirty(true)
  }, [])

  // ── Render ──────────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
        <NoteDetailSkeleton />
      </div>
    )
  }

  if (isError || !note) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
        <p className="text-sm text-destructive">Note not found or failed to load.</p>
        <Button variant="ghost" size="sm" className="mt-4" onClick={() => router.back()}>
          ← Back
        </Button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
      {/* Back + actions */}
      <div className="mb-6 flex items-center justify-between gap-2">
        <Button
          id="back-btn"
          variant="ghost"
          size="sm"
          className="text-muted-foreground"
          onClick={() => router.push('/productivity/notes')}
        >
          ← Notes
        </Button>

        <div className="flex gap-2">
          <Button
            id="delete-note-btn"
            variant="outline"
            size="sm"
            disabled={isDeleting || isSaving}
            className="text-destructive hover:text-destructive"
            onClick={() => {
              if (confirm(`Delete "${note.title}"?`)) remove()
            }}
          >
            {isDeleting ? 'Deleting…' : 'Delete'}
          </Button>
          <Button
            id="save-note-btn"
            size="sm"
            disabled={!dirty || isSaving}
            onClick={() => save({ title, tags })}
          >
            {isSaving ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </div>

      {/* Title */}
      <Input
        id="note-title-input"
        value={title}
        onChange={(e) => {
          setTitle(e.target.value)
          setDirty(true)
        }}
        className="mb-2 border-0 bg-transparent px-3 text-2xl font-bold shadow-none ring-0 focus-visible:ring-0"
        placeholder="Untitled"
      />

      {/* Meta */}
      <p className="mb-4 text-xs text-muted-foreground">
        Updated {formatDate(note.updatedAt)} · Created {formatDate(note.createdAt)}
      </p>

      {/* Tags */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {tags.map((t) => (
          <TagPill key={t} tag={t} onRemove={() => removeTag(t)} />
        ))}
        <form
          className="flex items-center gap-1"
          onSubmit={(e) => {
            e.preventDefault()
            addTag()
          }}
        >
          <Input
            id="tag-input"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            placeholder="+ tag"
            className="h-6 w-24 border-0 bg-transparent px-1 py-0 text-xs shadow-none ring-0 focus-visible:ring-0"
          />
        </form>
      </div>

      {/* Content — auto-saves to IDB on every keystroke, syncs to API after 5 s idle */}
      <div className="rounded-xl border bg-card p-6">
        <NotesContentDisplay
          noteId={noteId}
          content={note.content}
          onUpdate={(data) => {
            save({ content: data.content })
            // Extract [[note-id]] wikilinks from TipTap JSON text nodes
            const json = data.content
            const text = extractText(json)
            const ids = extractNoteLinks(text)
            syncLinks(ids)
          }}
        />
      </div>

      {/* Backlinks */}
      {backlinks.length > 0 && (
        <div className="mt-8 border-t pt-6">
          <h3 className="text-sm font-semibold mb-3 text-muted-foreground">
            Backlinks ({backlinks.length})
          </h3>
          <div className="space-y-1">
            {backlinks.map((bl) => (
              <Link
                key={bl.id}
                href={`/productivity/notes/${bl.id}`}
                className="flex items-center gap-2 text-sm text-primary hover:underline"
              >
                ← {bl.title || 'Untitled'}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
