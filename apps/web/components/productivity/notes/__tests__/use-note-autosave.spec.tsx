import { ApiError, type Note, notesApi } from '@repo/api-client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import * as idb from 'idb-keyval'
import type React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { draftKey, useNoteAutosave } from '../hooks/use-note-autosave'

const doc = (t: string) => ({
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: t }] }]
})

function makeNote(overrides: Partial<Note> = {}): Note {
  return {
    id: 1,
    title: 'Plan',
    excerpt: '',
    tags: [],
    folderId: null,
    isPinned: false,
    archivedAt: null,
    deletedAt: null,
    dailyDate: null,
    wordCount: 0,
    version: 1,
    createdAt: '',
    updatedAt: '',
    content: doc('hello'),
    templateKey: null,
    ...overrides
  }
}

/** A stand-in for the note editor handle: just enough for the hook. */
function fakeEditor(initial: unknown) {
  let content = initial
  return {
    getDoc: () => content,
    /** Test-only: pretend the user typed. */
    set: (next: unknown) => {
      content = next
    },
    setDoc: vi.fn((next: unknown) => {
      content = next
    }),
    focusStart: vi.fn(),
    getMarkdown: () => '',
    appendMarkdown: vi.fn(() => false)
  }
}

function setup(note = makeNote()) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  )
  const hook = renderHook(({ n }) => useNoteAutosave(n, { debounceMs: 20 }), {
    wrapper,
    initialProps: { n: note }
  })
  const editor = fakeEditor(note.content)
  act(() => hook.result.current.bindEditor(editor as never))
  return { ...hook, editor, qc }
}

const store = () => (idb as unknown as { __store: Map<string, unknown> }).__store

beforeEach(() => store().clear())
afterEach(() => vi.restoreAllMocks())

describe('useNoteAutosave', () => {
  it('sends title and body together with the base version, then clears the draft', async () => {
    const update = vi
      .spyOn(notesApi, 'update')
      .mockImplementation(async (_id, body) => makeNote({ ...body, version: 2 } as Partial<Note>))
    const { result, editor } = setup()
    act(() => {
      result.current.setTitle('Plan v2')
      editor.set(doc('hello world'))
      result.current.markContentDirty()
    })
    await waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    expect(update.mock.calls[0]![1]).toEqual({
      version: 1,
      title: 'Plan v2',
      content: doc('hello world')
    })
    await waitFor(() => expect(result.current.status).toBe('saved'))
    await waitFor(() => expect(store().has(draftKey(1))).toBe(false))
  })

  it('keeps a title typed while a body save is in flight (the old revert bug)', async () => {
    let finish!: (n: Note) => void
    const update = vi
      .spyOn(notesApi, 'update')
      .mockImplementationOnce(
        () =>
          new Promise<Note>((r) => {
            finish = r
          })
      )
      .mockImplementation(async (_id, body) => makeNote({ ...body, version: 3 } as Partial<Note>))
    const { result, editor } = setup()
    act(() => {
      editor.set(doc('body edit'))
      result.current.markContentDirty()
    })
    await waitFor(() => expect(result.current.status).toBe('saving'))
    act(() => result.current.setTitle('Typed during save'))
    await act(async () => finish(makeNote({ content: doc('body edit'), version: 2 })))
    expect(result.current.title).toBe('Typed during save')
    await waitFor(() => expect(update).toHaveBeenCalledTimes(2))
    expect(update.mock.calls[1]![1]).toMatchObject({ version: 2, title: 'Typed during save' })
  })

  it('keeps the draft and reports offline when the network fails', async () => {
    vi.spyOn(notesApi, 'update').mockRejectedValue(new TypeError('Failed to fetch'))
    const { result, editor } = setup()
    act(() => {
      editor.set(doc('unsaved'))
      result.current.markContentDirty()
    })
    await waitFor(() => expect(result.current.status).toBe('offline'))
    await waitFor(() =>
      expect(store().get(draftKey(1))).toMatchObject({ content: doc('unsaved'), baseVersion: 1 })
    )
  })

  it('stops on a 409 and lets the user reload or overwrite', async () => {
    const server = makeNote({ title: 'Changed elsewhere', version: 5, content: doc('theirs') })
    const update = vi.spyOn(notesApi, 'update').mockRejectedValueOnce(new ApiError(409, 'conflict'))
    vi.spyOn(notesApi, 'get').mockResolvedValue(server)
    const { result, editor } = setup()
    act(() => {
      editor.set(doc('mine'))
      result.current.markContentDirty()
    })
    await waitFor(() => expect(result.current.status).toBe('conflict'))
    expect(result.current.conflict?.version).toBe(5)

    update.mockImplementation(async (_id, body) =>
      makeNote({ ...body, version: 6 } as Partial<Note>)
    )
    act(() => result.current.resolveConflict('overwrite'))
    await waitFor(() => expect(update).toHaveBeenCalledTimes(2))
    expect(update.mock.calls[1]![1]).toMatchObject({ version: 5, content: doc('mine') })
  })

  it('reload after a conflict adopts the server copy', async () => {
    vi.spyOn(notesApi, 'update').mockRejectedValue(new ApiError(409, 'conflict'))
    vi.spyOn(notesApi, 'get').mockResolvedValue(
      makeNote({ title: 'Theirs', version: 4, content: doc('theirs') })
    )
    const { result, editor } = setup()
    act(() => {
      editor.set(doc('mine'))
      result.current.markContentDirty()
    })
    await waitFor(() => expect(result.current.status).toBe('conflict'))
    act(() => result.current.resolveConflict('reload'))
    expect(result.current.title).toBe('Theirs')
    expect(editor.getDoc()).toEqual(doc('theirs'))
  })

  it('flushes a pending save when the editor unmounts', async () => {
    const update = vi.spyOn(notesApi, 'update').mockResolvedValue(makeNote({ version: 2 }))
    const { result, unmount } = setup()
    act(() => result.current.setTitle('Leaving quickly'))
    unmount()
    await waitFor(() =>
      expect(update).toHaveBeenCalledWith(1, expect.objectContaining({ title: 'Leaving quickly' }))
    )
  })

  it('offers, rather than silently applies, a draft older than the server copy', async () => {
    store().set(draftKey(1), {
      noteId: 1,
      baseVersion: 1,
      title: 'Old draft',
      tags: [],
      content: doc('old'),
      dirty: ['title'],
      savedAt: 1
    })
    const { result } = setup(makeNote({ version: 3 }))
    await waitFor(() => expect(result.current.staleDraft?.title).toBe('Old draft'))
    expect(result.current.title).toBe('Plan')
  })

  it('silently resumes a draft based on the current version', async () => {
    const update = vi
      .spyOn(notesApi, 'update')
      .mockResolvedValue(makeNote({ title: 'Resumed', version: 2 }))
    store().set(draftKey(1), {
      noteId: 1,
      baseVersion: 1,
      title: 'Resumed',
      tags: [],
      content: doc('hello'),
      dirty: ['title'],
      savedAt: 1
    })
    const { result } = setup()
    await waitFor(() => expect(result.current.title).toBe('Resumed'))
    await waitFor(() => expect(update).toHaveBeenCalledWith(1, { version: 1, title: 'Resumed' }))
  })
})
