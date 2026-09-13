'use client'

import {
  isConflict,
  isNetworkError,
  type Note,
  notesApi,
  type UpdateNoteInput
} from '@repo/api-client'
import type { DocNode } from '@repo/core'
import { useQueryClient } from '@tanstack/react-query'
import type { Editor } from '@tiptap/core'
import { del, get, set } from 'idb-keyval'
import { useCallback, useEffect, useRef, useState } from 'react'
import { noteKeys } from '../notes-keys'
import { noteError, patchSummaries, toSummary } from '../use-note-actions'

/*
 * One save pipeline for a note's title, tags and body.
 *
 * - Every change marks its field dirty, writes a local draft (IndexedDB, throttled) and arms one
 *   debounce. Only dirty fields are sent, with the version the edits were based on.
 * - The draft is deleted only after the server acknowledges a save *and* nothing changed while
 *   it was in flight — so a failed or interrupted save never loses text.
 * - Pending saves are flushed (never cancelled) when the tab hides, the page unloads, or the
 *   editor unmounts. Unloads use a keepalive request.
 * - A 409 means the note changed elsewhere: saving stops and the user chooses what to keep.
 */

export type SaveStatus = 'idle' | 'dirty' | 'saving' | 'saved' | 'offline' | 'conflict' | 'error'
type Field = 'title' | 'tags' | 'content'

export interface NoteDraft {
  noteId: number
  baseVersion: number
  title: string
  tags: string[]
  content: DocNode
  dirty: Field[]
  savedAt: number
}

export const draftKey = (id: number) => `note-draft-${id}`
const DEBOUNCE_MS = 1200
const DRAFT_THROTTLE_MS = 400
const RETRY_DELAYS = [3_000, 10_000, 30_000]

const sameTags = (a: string[], b: string[]) =>
  a.length === b.length && a.every((t, i) => t === b[i])
const sameDoc = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

export interface NoteAutosave {
  title: string
  tags: string[]
  status: SaveStatus
  error: string | null
  lastSavedAt: number | null
  /** The server's copy when a save hit a 409. */
  conflict: Note | null
  /** A local draft from an earlier session that's older than the server's copy. */
  staleDraft: NoteDraft | null
  setTitle(title: string): void
  setTags(tags: string[]): void
  /** Call from the editor's onUpdate; the JSON is read lazily at save time. */
  markContentDirty(): void
  bindEditor(editor: Editor | null): void
  flush(): Promise<void>
  resolveConflict(choice: 'reload' | 'overwrite'): void
  resolveStaleDraft(choice: 'restore' | 'discard'): void
}

export function useNoteAutosave(note: Note, options: { debounceMs?: number } = {}): NoteAutosave {
  const debounceMs = options.debounceMs ?? DEBOUNCE_MS
  const qc = useQueryClient()
  const id = note.id

  const [title, setTitleState] = useState(note.title)
  const [tags, setTagsState] = useState(note.tags)
  const [status, setStatusState] = useState<SaveStatus>('idle')
  const [error, setError] = useState<string | null>(null)
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null)
  const [conflict, setConflict] = useState<Note | null>(null)
  const [staleDraft, setStaleDraft] = useState<NoteDraft | null>(null)

  // Refs hold the truth the async pipeline works with; state mirrors it for rendering.
  const editor = useRef<Editor | null>(null)
  const titleRef = useRef(note.title)
  const tagsRef = useRef(note.tags)
  const pendingContent = useRef<DocNode | null>(null)
  const baseVersion = useRef(note.version)
  const dirty = useRef(new Set<Field>())
  const editSeq = useRef(0)
  const statusRef = useRef<SaveStatus>('idle')
  const saving = useRef<Promise<void> | null>(null)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const draftTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const retry = useRef(0)
  const mounted = useRef(true)

  const setStatus = useCallback((s: SaveStatus) => {
    statusRef.current = s
    if (mounted.current) setStatusState(s)
  }, [])

  const currentContent = useCallback(
    (): DocNode =>
      (editor.current?.getJSON() as DocNode | undefined) ?? pendingContent.current ?? note.content,
    [note.content]
  )

  const writeDraft = useCallback(() => {
    clearTimeout(draftTimer.current)
    draftTimer.current = setTimeout(() => {
      if (dirty.current.size === 0) return
      const draft: NoteDraft = {
        noteId: id,
        baseVersion: baseVersion.current,
        title: titleRef.current,
        tags: tagsRef.current,
        content: currentContent(),
        dirty: [...dirty.current],
        savedAt: Date.now()
      }
      void set(draftKey(id), draft).catch(() => undefined)
    }, DRAFT_THROTTLE_MS)
  }, [id, currentContent])

  const payload = useCallback(
    (fields: Set<Field>): UpdateNoteInput => {
      const body: UpdateNoteInput = { version: baseVersion.current }
      if (fields.has('title')) body.title = titleRef.current
      if (fields.has('tags')) body.tags = tagsRef.current
      if (fields.has('content')) body.content = currentContent()
      return body
    },
    [currentContent]
  )

  const applyServer = useCallback((server: Note) => {
    titleRef.current = server.title
    tagsRef.current = server.tags
    baseVersion.current = server.version
    if (mounted.current) {
      setTitleState(server.title)
      setTagsState(server.tags)
    }
    const ed = editor.current
    if (ed && !sameDoc(ed.getJSON(), server.content)) {
      const { from, to } = ed.state.selection
      ed.commands.setContent(server.content, { emitUpdate: false })
      const max = ed.state.doc.content.size
      ed.commands.setTextSelection({ from: Math.min(from, max), to: Math.min(to, max) })
    } else if (!ed) {
      pendingContent.current = server.content
    }
  }, [])

  const save = useCallback(async (): Promise<void> => {
    clearTimeout(saveTimer.current)
    if (statusRef.current === 'conflict') return
    if (saving.current) {
      // One request at a time; whatever changed meanwhile goes out right after.
      await saving.current
      if (dirty.current.size > 0) return save()
      return
    }
    if (dirty.current.size === 0) return

    const sending = new Set(dirty.current)
    const seq = editSeq.current
    const body = payload(sending)
    dirty.current.clear()
    setStatus('saving')

    const run = (async () => {
      try {
        const server = await notesApi.update(id, body)
        baseVersion.current = server.version
        retry.current = 0
        qc.setQueryData(noteKeys.detail(id), server)
        patchSummaries(qc, id, toSummary(server))
        if (sending.has('title')) void qc.invalidateQueries({ queryKey: noteKeys.allRefs })
        if (sending.has('content')) {
          void qc.invalidateQueries({ queryKey: noteKeys.graph, refetchType: 'none' })
          void qc.invalidateQueries({ queryKey: noteKeys.allBacklinks, refetchType: 'none' })
        }
        if (sending.has('tags'))
          void qc.invalidateQueries({ queryKey: noteKeys.tags, refetchType: 'none' })
        // Only now is the local copy redundant — and only if nothing changed in the meantime.
        if (editSeq.current === seq && dirty.current.size === 0)
          void del(draftKey(id)).catch(() => undefined)
        if (mounted.current) {
          setLastSavedAt(Date.now())
          setError(null)
        }
        setStatus(dirty.current.size > 0 ? 'dirty' : 'saved')
      } catch (err) {
        for (const f of sending) dirty.current.add(f)
        writeDraft()
        if (isConflict(err)) {
          const latest = await notesApi.get(id).catch(() => null)
          if (mounted.current) setConflict(latest)
          setStatus('conflict')
        } else if (isNetworkError(err)) {
          setStatus('offline')
          const delay = RETRY_DELAYS[Math.min(retry.current++, RETRY_DELAYS.length - 1)]
          saveTimer.current = setTimeout(() => void save(), delay)
        } else {
          if (mounted.current) setError(noteError(err, 'Could not save'))
          setStatus('error')
        }
      }
    })()
    saving.current = run
    await run
    saving.current = null
    if (dirty.current.size > 0 && statusRef.current === 'dirty') {
      saveTimer.current = setTimeout(() => void save(), debounceMs)
    }
  }, [id, qc, payload, setStatus, writeDraft, debounceMs])

  const markDirty = useCallback(
    (field: Field) => {
      editSeq.current++
      dirty.current.add(field)
      if (statusRef.current !== 'conflict' && statusRef.current !== 'saving') setStatus('dirty')
      writeDraft()
      if (statusRef.current === 'conflict') return
      clearTimeout(saveTimer.current)
      saveTimer.current = setTimeout(() => void save(), debounceMs)
    },
    [save, setStatus, writeDraft, debounceMs]
  )

  const setTitle = useCallback(
    (next: string) => {
      titleRef.current = next
      setTitleState(next)
      markDirty('title')
    },
    [markDirty]
  )

  const setTags = useCallback(
    (next: string[]) => {
      tagsRef.current = next
      setTagsState(next)
      markDirty('tags')
    },
    [markDirty]
  )

  const markContentDirty = useCallback(() => markDirty('content'), [markDirty])

  const bindEditor = useCallback((ed: Editor | null) => {
    editor.current = ed
    if (ed && pendingContent.current) {
      ed.commands.setContent(pendingContent.current, { emitUpdate: false })
      pendingContent.current = null
    }
  }, [])

  /** Page is going away: send what we can with keepalive; the draft covers the rest. */
  const flushOnUnload = useCallback(() => {
    if (dirty.current.size === 0 || statusRef.current === 'conflict') return
    const body = payload(dirty.current)
    const draft: NoteDraft = {
      noteId: id,
      baseVersion: baseVersion.current,
      title: titleRef.current,
      tags: tagsRef.current,
      content: currentContent(),
      dirty: [...dirty.current],
      savedAt: Date.now()
    }
    void set(draftKey(id), draft).catch(() => undefined)
    notesApi.flushUpdate(id, body)
  }, [id, payload, currentContent])

  // ── Lifecycle ─────────────────────────────────────────────────────────────

  // Recover a draft left by a crash, a closed tab or an offline session.
  // biome-ignore lint/correctness/useExhaustiveDependencies: intentionally mount-only
  useEffect(() => {
    let cancelled = false
    void get<NoteDraft>(draftKey(id))
      .then((draft) => {
        if (cancelled || !draft) return
        const identical =
          draft.title === note.title &&
          sameTags(draft.tags, note.tags) &&
          sameDoc(draft.content, note.content)
        if (identical) return void del(draftKey(id))
        if (draft.baseVersion === note.version) {
          // Nothing changed on the server since — the draft is simply newer. Resume it.
          titleRef.current = draft.title
          tagsRef.current = draft.tags
          setTitleState(draft.title)
          setTagsState(draft.tags)
          if (editor.current)
            editor.current.commands.setContent(draft.content, { emitUpdate: false })
          else pendingContent.current = draft.content
          for (const f of draft.dirty) dirty.current.add(f)
          editSeq.current++
          setStatus('dirty')
          saveTimer.current = setTimeout(() => void save(), 300)
        } else {
          setStaleDraft(draft)
        }
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
    // Runs once per note; the note prop is the version the draft is compared against.
  }, [id])

  // Adopt newer server copies (another tab/device) when there's nothing local to lose.
  useEffect(() => {
    if (note.version <= baseVersion.current) return
    const s = statusRef.current
    if (dirty.current.size === 0 && s !== 'saving' && s !== 'conflict') applyServer(note)
    // When dirty, the next save gets a 409 and the conflict flow takes over.
  }, [note, applyServer])

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') void save()
    }
    const onOnline = () => {
      if (statusRef.current === 'offline') void save()
    }
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', flushOnUnload)
    window.addEventListener('online', onOnline)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', flushOnUnload)
      window.removeEventListener('online', onOnline)
    }
  }, [save, flushOnUnload])

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      clearTimeout(draftTimer.current)
      // Navigating away inside the app: the JS context lives on, so a normal save completes.
      if (dirty.current.size > 0) void save()
    }
  }, [save])

  // ── Resolutions ───────────────────────────────────────────────────────────

  const resolveConflict = useCallback(
    (choice: 'reload' | 'overwrite') => {
      const latest = conflict
      setConflict(null)
      if (!latest) {
        setStatus('dirty')
        return
      }
      if (choice === 'reload') {
        dirty.current.clear()
        applyServer(latest)
        qc.setQueryData(noteKeys.detail(id), latest)
        void del(draftKey(id)).catch(() => undefined)
        setStatus('saved')
      } else {
        baseVersion.current = latest.version
        dirty.current = new Set<Field>(['title', 'tags', 'content'])
        setStatus('dirty')
        void save()
      }
    },
    [conflict, applyServer, qc, id, save, setStatus]
  )

  const resolveStaleDraft = useCallback(
    (choice: 'restore' | 'discard') => {
      const draft = staleDraft
      setStaleDraft(null)
      if (!draft) return
      if (choice === 'discard') {
        void del(draftKey(id)).catch(() => undefined)
        return
      }
      titleRef.current = draft.title
      tagsRef.current = draft.tags
      setTitleState(draft.title)
      setTagsState(draft.tags)
      editor.current?.commands.setContent(draft.content, { emitUpdate: false })
      baseVersion.current = note.version
      dirty.current = new Set<Field>(['title', 'tags', 'content'])
      editSeq.current++
      setStatus('dirty')
      void save()
    },
    [staleDraft, id, note.version, save, setStatus]
  )

  return {
    title,
    tags,
    status,
    error,
    lastSavedAt,
    conflict,
    staleDraft,
    setTitle,
    setTags,
    markContentDirty,
    bindEditor,
    flush: save,
    resolveConflict,
    resolveStaleDraft
  }
}
