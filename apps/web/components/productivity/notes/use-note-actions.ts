'use client'

import {
  ApiError,
  type BulkNoteAction,
  type CreateNoteInput,
  type Note,
  type NotePage,
  type NoteSummary,
  notesApi
} from '@repo/api-client'
import {
  type InfiniteData,
  type QueryClient,
  useMutation,
  useQueryClient
} from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { noteKeys } from './notes-keys'

type Pages = InfiniteData<NotePage>

export function noteError(err: unknown, fallback: string): string {
  return err instanceof ApiError ? err.message : fallback
}

export function toSummary(n: Note | NoteSummary): NoteSummary {
  const {
    id,
    title,
    excerpt,
    tags,
    folderId,
    isPinned,
    archivedAt,
    deletedAt,
    dailyDate,
    wordCount,
    version,
    createdAt,
    updatedAt
  } = n
  return {
    id,
    title,
    excerpt,
    tags,
    folderId,
    isPinned,
    archivedAt,
    deletedAt,
    dailyDate,
    wordCount,
    version,
    createdAt,
    updatedAt
  }
}

/** Updates a note's row wherever it appears in cached lists (without refetching them). */
export function patchSummaries(qc: QueryClient, id: number, patch: Partial<NoteSummary>) {
  qc.setQueriesData<Pages>({ queryKey: noteKeys.lists }, (data) =>
    data
      ? {
          ...data,
          pages: data.pages.map((p) => ({
            ...p,
            items: p.items.map((n) => (n.id === id ? { ...n, ...patch } : n))
          }))
        }
      : data
  )
}

/** Removes rows from every cached list; returns a function that puts them back. */
function removeFromLists(qc: QueryClient, ids: number[]) {
  const snapshot = qc.getQueriesData<Pages>({ queryKey: noteKeys.lists })
  const drop = new Set(ids)
  qc.setQueriesData<Pages>({ queryKey: noteKeys.lists }, (data) =>
    data
      ? {
          ...data,
          pages: data.pages.map((p) => ({ ...p, items: p.items.filter((n) => !drop.has(n.id)) }))
        }
      : data
  )
  return () => {
    for (const [key, data] of snapshot) qc.setQueryData(key, data)
  }
}

/** Lists, counts and the dashboard card depend on which notes exist and where. */
function refreshListings(qc: QueryClient) {
  void qc.invalidateQueries({ queryKey: noteKeys.lists })
  void qc.invalidateQueries({ queryKey: noteKeys.counts })
  void qc.invalidateQueries({ queryKey: noteKeys.graph, refetchType: 'none' })
  void qc.invalidateQueries({ queryKey: noteKeys.tags, refetchType: 'none' })
  void qc.invalidateQueries({ queryKey: ['dashboard'], refetchType: 'none' })
}

/** New notes open immediately with a valid empty doc (or a template) — no title prompt first. */
export function useCreateNote() {
  const qc = useQueryClient()
  const router = useRouter()
  return useMutation({
    mutationFn: (input: CreateNoteInput & { navigate?: boolean }) => {
      const { navigate: _n, ...rest } = input
      return notesApi.create(rest)
    },
    onSuccess: (note, input) => {
      qc.setQueryData(noteKeys.detail(note.id), note)
      if (input.navigate !== false) router.push(`/productivity/notes/${note.id}?new=1`)
    },
    onError: (err) => toast.error(noteError(err, 'Could not create the note')),
    onSettled: () => refreshListings(qc)
  })
}

export function useOpenDailyNote() {
  const qc = useQueryClient()
  const router = useRouter()
  return useMutation({
    mutationFn: (params: { date?: string; today: string }) => notesApi.daily(params),
    onSuccess: (note) => {
      qc.setQueryData(noteKeys.detail(note.id), note)
      router.push(`/productivity/notes/${note.id}`)
    },
    onError: (err) => toast.error(noteError(err, 'Could not open the daily note')),
    onSettled: () => refreshListings(qc)
  })
}

export function useTogglePin() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, isPinned }: { id: number; isPinned: boolean }) =>
      notesApi.update(id, { isPinned }),
    onMutate: ({ id, isPinned }) => patchSummaries(qc, id, { isPinned }),
    onSuccess: (note) =>
      qc.setQueryData<Note>(noteKeys.detail(note.id), (cur) =>
        cur ? { ...cur, isPinned: note.isPinned } : cur
      ),
    onError: (err, { id, isPinned }) => {
      patchSummaries(qc, id, { isPinned: !isPinned })
      toast.error(noteError(err, 'Could not update the pin'))
    },
    onSettled: () => refreshListings(qc)
  })
}

export function useMoveNote() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, folderId }: { id: number; folderId: string | null }) =>
      notesApi.update(id, { folderId }),
    onSuccess: (note) => {
      qc.setQueryData<Note>(noteKeys.detail(note.id), (cur) =>
        cur ? { ...cur, folderId: note.folderId } : cur
      )
      toast.success('Moved')
    },
    onError: (err) => toast.error(noteError(err, 'Could not move the note')),
    onSettled: () => refreshListings(qc)
  })
}

/** Trash / archive with an Undo toast; both are reversible so they don't need a confirm. */
export function useNoteLifecycle() {
  const qc = useQueryClient()
  const settle = (note?: Note) => {
    if (note) qc.setQueryData(noteKeys.detail(note.id), note)
    refreshListings(qc)
  }
  const restore = useMutation({
    mutationFn: (id: number) => notesApi.restore(id),
    onSuccess: (note) => toast.success(`Restored “${note.title}”`),
    onError: (err) => toast.error(noteError(err, 'Could not restore the note')),
    onSettled: (note) => settle(note)
  })
  const unarchive = useMutation({
    mutationFn: (id: number) => notesApi.unarchive(id),
    onSettled: (note) => settle(note)
  })
  const trash = useMutation({
    mutationFn: (note: Pick<Note, 'id' | 'title'>) => notesApi.trash(note.id),
    onMutate: (note) => ({ undo: removeFromLists(qc, [note.id]) }),
    onSuccess: (_n, note) =>
      toast.success(`Moved “${note.title}” to the trash`, {
        description: 'Deleted for good after 30 days.',
        action: { label: 'Undo', onClick: () => restore.mutate(note.id) }
      }),
    onError: (err, _n, ctx) => {
      ctx?.undo()
      toast.error(noteError(err, 'Could not move the note to the trash'))
    },
    onSettled: (note) => settle(note)
  })
  const archive = useMutation({
    mutationFn: (note: Pick<Note, 'id' | 'title'>) => notesApi.archive(note.id),
    onMutate: (note) => ({ undo: removeFromLists(qc, [note.id]) }),
    onSuccess: (_n, note) =>
      toast.success(`Archived “${note.title}”`, {
        action: { label: 'Undo', onClick: () => unarchive.mutate(note.id) }
      }),
    onError: (err, _n, ctx) => {
      ctx?.undo()
      toast.error(noteError(err, 'Could not archive the note'))
    },
    onSettled: (note) => settle(note)
  })
  const purge = useMutation({
    mutationFn: (id: number) => notesApi.purge(id),
    onMutate: (id) => ({ undo: removeFromLists(qc, [id]) }),
    onSuccess: () => toast.success('Deleted forever'),
    onError: (err, _id, ctx) => {
      ctx?.undo()
      toast.error(noteError(err, 'Could not delete the note'))
    },
    onSettled: (_r, _e, id) => {
      qc.removeQueries({ queryKey: noteKeys.detail(id) })
      refreshListings(qc)
    }
  })
  const emptyTrash = useMutation({
    mutationFn: () => notesApi.emptyTrash(),
    onSuccess: ({ deleted }) =>
      toast.success(`Deleted ${deleted} note${deleted === 1 ? '' : 's'} forever`),
    onError: (err) => toast.error(noteError(err, 'Could not empty the trash')),
    onSettled: () => refreshListings(qc)
  })
  return { trash, restore, archive, unarchive, purge, emptyTrash }
}

export function useDuplicateNote() {
  const qc = useQueryClient()
  const router = useRouter()
  return useMutation({
    mutationFn: (id: number) => notesApi.duplicate(id),
    onSuccess: (note) => {
      qc.setQueryData(noteKeys.detail(note.id), note)
      router.push(`/productivity/notes/${note.id}`)
    },
    onError: (err) => toast.error(noteError(err, 'Could not duplicate the note')),
    onSettled: () => refreshListings(qc)
  })
}

export function useBulkNotes() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      ids,
      action,
      folderId
    }: {
      ids: number[]
      action: BulkNoteAction
      folderId?: string | null
    }) => notesApi.bulk(ids, action, folderId),
    onMutate: ({ ids, action }) => (action === 'move' ? {} : { undo: removeFromLists(qc, ids) }),
    onSuccess: ({ count }, { action }) => {
      const verb = {
        trash: 'Moved to trash',
        restore: 'Restored',
        archive: 'Archived',
        unarchive: 'Unarchived',
        move: 'Moved',
        purge: 'Deleted forever'
      }[action]
      toast.success(`${verb}: ${count} note${count === 1 ? '' : 's'}`)
    },
    onError: (err, _v, ctx) => {
      ctx?.undo?.()
      toast.error(noteError(err, 'Could not update those notes'))
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: noteKeys.details })
      refreshListings(qc)
    }
  })
}

export function useFolderActions() {
  const qc = useQueryClient()
  const done = () => {
    void qc.invalidateQueries({ queryKey: noteKeys.folders })
    refreshListings(qc)
  }
  return {
    create: useMutation({
      mutationFn: ({ name, parentId }: { name: string; parentId?: string | null }) =>
        notesApi.createFolder(name, parentId),
      onError: (err) => toast.error(noteError(err, 'Could not create the folder')),
      onSettled: done
    }),
    rename: useMutation({
      mutationFn: ({ id, name }: { id: string; name: string }) =>
        notesApi.updateFolder(id, { name }),
      onError: (err) => toast.error(noteError(err, 'Could not rename the folder')),
      onSettled: done
    }),
    move: useMutation({
      mutationFn: ({ id, parentId }: { id: string; parentId: string | null }) =>
        notesApi.updateFolder(id, { parentId }),
      onError: (err) => toast.error(noteError(err, 'Could not move the folder')),
      onSettled: done
    }),
    remove: useMutation({
      mutationFn: (id: string) => notesApi.deleteFolder(id),
      onSuccess: () => toast.success('Folder deleted — its notes are now unfiled'),
      onError: (err) => toast.error(noteError(err, 'Could not delete the folder')),
      onSettled: done
    })
  }
}

export function useRenameTag() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ from, to }: { from: string; to: string }) => notesApi.renameTag(from, to),
    onSuccess: ({ updated }, { to }) =>
      toast.success(
        `${to ? 'Renamed' : 'Removed'} the tag on ${updated} note${updated === 1 ? '' : 's'}`
      ),
    onError: (err) => toast.error(noteError(err, 'Could not update the tag')),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: noteKeys.tags })
      void qc.invalidateQueries({ queryKey: noteKeys.details })
      refreshListings(qc)
    }
  })
}
