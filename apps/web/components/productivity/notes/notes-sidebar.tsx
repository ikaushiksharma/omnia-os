'use client'

import type { NoteFolder } from '@repo/api-client'
import { notesApi } from '@repo/api-client'
import type { DocNode } from '@repo/core'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@repo/ui/components/alert-dialog'
import { Button } from '@repo/ui/components/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@repo/ui/components/dropdown-menu'
import { Input } from '@repo/ui/components/input'
import { cn } from '@repo/ui/lib/utils'
import { useQueryClient } from '@tanstack/react-query'
import {
  Archive,
  CalendarDays,
  ChevronRight,
  Download,
  FileText,
  Folder,
  FolderPlus,
  Hash,
  MoreHorizontal,
  Network,
  Pin,
  Sun,
  Trash2,
  Upload
} from 'lucide-react'
import Link from 'next/link'
import { useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useToday } from '@/lib/hooks/use-today'
import { noteKeys } from './notes-keys'
import { noteError, useFolderActions, useOpenDailyNote, useRenameTag } from './use-note-actions'
import { useNoteCounts, useNoteFolders, useNoteTags } from './use-notes-queries'
import { type NotesView, useNotesView } from './use-notes-view'

function NavItem({
  icon: Icon,
  label,
  count,
  active,
  onClick,
  indent = 0,
  trailing
}: {
  icon: React.ElementType
  label: string
  count?: number
  active?: boolean
  onClick: () => void
  indent?: number
  trailing?: React.ReactNode
}) {
  return (
    <div
      className={cn(
        'group flex items-center rounded-lg',
        active
          ? 'bg-muted font-medium text-foreground'
          : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
      )}
    >
      <button
        type="button"
        onClick={onClick}
        aria-current={active ? 'page' : undefined}
        className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{ paddingLeft: `${0.5 + indent * 0.9}rem` }}
      >
        <Icon className="size-4 shrink-0" aria-hidden />
        <span className="truncate">{label}</span>
        {count !== undefined && count > 0 && (
          <span className="ml-auto pl-2 text-xs tabular-nums opacity-70">{count}</span>
        )}
      </button>
      {trailing}
    </div>
  )
}

interface TreeNode extends NoteFolder {
  children: TreeNode[]
}

function buildTree(folders: NoteFolder[]): TreeNode[] {
  const byId = new Map<string, TreeNode>(folders.map((f) => [f.id, { ...f, children: [] }]))
  const roots: TreeNode[] = []
  for (const node of byId.values()) {
    const parent = node.parentId ? byId.get(node.parentId) : undefined
    if (parent) parent.children.push(node)
    else roots.push(node)
  }
  return roots
}

function FolderRow({
  node,
  depth,
  counts,
  view,
  onSelect,
  onRequestNew
}: {
  node: TreeNode
  depth: number
  counts: Record<string, number>
  view: NotesView
  onSelect: (id: string) => void
  onRequestNew: (parentId: string) => void
}) {
  const [open, setOpen] = useState(true)
  const [renaming, setRenaming] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const actions = useFolderActions()
  const active = view.kind === 'all' && view.folderId === node.id

  return (
    <li>
      {renaming ? (
        <form
          className="px-1 py-0.5"
          onSubmit={(e) => {
            e.preventDefault()
            const name = String(new FormData(e.currentTarget).get('name') ?? '').trim()
            if (name && name !== node.name) actions.rename.mutate({ id: node.id, name })
            setRenaming(false)
          }}
        >
          <Input
            name="name"
            defaultValue={node.name}
            autoFocus
            onBlur={(e) => e.currentTarget.form?.requestSubmit()}
            className="h-8"
            aria-label="Folder name"
          />
        </form>
      ) : (
        <NavItem
          icon={Folder}
          label={node.name}
          count={counts[node.id]}
          active={active}
          indent={depth}
          onClick={() => onSelect(node.id)}
          trailing={
            <span className="flex items-center pr-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 max-lg:opacity-100 [@media(hover:none)]:opacity-100">
              {node.children.length > 0 && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={open ? `Collapse ${node.name}` : `Expand ${node.name}`}
                  aria-expanded={open}
                  onClick={() => setOpen((o) => !o)}
                >
                  <ChevronRight
                    className={cn(
                      'transition-transform motion-reduce:transition-none',
                      open && 'rotate-90'
                    )}
                  />
                </Button>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Folder actions for ${node.name}`}
                  >
                    <MoreHorizontal />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => setRenaming(true)}>Rename</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => onRequestNew(node.id)}>
                    New subfolder
                  </DropdownMenuItem>
                  {node.parentId && (
                    <DropdownMenuItem
                      onSelect={() => actions.move.mutate({ id: node.id, parentId: null })}
                    >
                      Move to top level
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem variant="destructive" onSelect={() => setConfirmDelete(true)}>
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </span>
          }
        />
      )}
      {open && node.children.length > 0 && (
        <ul>
          {node.children.map((child) => (
            <FolderRow
              key={child.id}
              node={child}
              depth={depth + 1}
              counts={counts}
              view={view}
              onSelect={onSelect}
              onRequestNew={onRequestNew}
            />
          ))}
        </ul>
      )}
      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{node.name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              Its subfolders are deleted too. Notes inside aren't deleted, they move to Unfiled.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => actions.remove.mutate(node.id)}>
              Delete folder
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  )
}

function TagRenameDialog({ tag, onClose }: { tag: string | null; onClose: () => void }) {
  const rename = useRenameTag()
  const { view, setView } = useNotesView()
  return (
    <AlertDialog open={tag !== null} onOpenChange={(o) => !o && onClose()}>
      <AlertDialogContent>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (!tag) return
            const to = String(new FormData(e.currentTarget).get('to') ?? '')
            rename.mutate({ from: tag, to })
            if (view.tag === tag) setView({ tag: to.trim().toLowerCase() || null })
            onClose()
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Rename #{tag}</AlertDialogTitle>
            <AlertDialogDescription>
              Renames the tag on every note. Use an existing tag's name to merge them; leave it
              empty to remove it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Input name="to" defaultValue={tag ?? ''} autoFocus aria-label="New tag name" />
          <AlertDialogFooter>
            <AlertDialogCancel type="button">Cancel</AlertDialogCancel>
            <Button type="submit">Save</Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function NotesSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const today = useToday()
  const { view, setView } = useNotesView()
  const counts = useNoteCounts()
  const folders = useNoteFolders()
  const tags = useNoteTags()
  const openDaily = useOpenDailyNote()
  const folderActions = useFolderActions()
  const qc = useQueryClient()
  const [newFolderParent, setNewFolderParent] = useState<string | null | undefined>(undefined)
  const [renamingTag, setRenamingTag] = useState<string | null>(null)
  const [showAllTags, setShowAllTags] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const tree = useMemo(() => buildTree(folders.data ?? []), [folders.data])
  const c = counts.data

  const go = (next: Partial<NotesView>) => {
    setView({ kind: 'all', folderId: null, tag: null, q: '', ...next }, { toList: true })
    onNavigate?.()
  }

  const exportAll = async () => {
    try {
      const data = await notesApi.exportAll()
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      )
      const a = document.createElement('a')
      a.href = url
      a.download = `omnia-notes-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (err) {
      toast.error(noteError(err, 'Export failed'))
    }
  }

  const importFile = async (file: File) => {
    try {
      const text = await file.text()
      const parsed = JSON.parse(text) as {
        notes?: { title: string; content: DocNode; tags?: string[] }[]
      }
      if (!Array.isArray(parsed.notes)) throw new Error('Not an Omnia notes export')
      const { imported } = await notesApi.importMany(
        parsed.notes.map(({ title, content, tags }) => ({ title, content, tags }))
      )
      toast.success(`Imported ${imported} note${imported === 1 ? '' : 's'}`)
      void qc.invalidateQueries({ queryKey: noteKeys.all })
    } catch (err) {
      toast.error(noteError(err, (err as Error).message || 'Import failed'))
    }
  }

  const visibleTags = showAllTags ? (tags.data ?? []) : (tags.data ?? []).slice(0, 8)

  return (
    <nav aria-label="Notes" className="flex h-full flex-col gap-4 overflow-y-auto p-3">
      <Button
        variant="outline"
        className="justify-start"
        disabled={!today || openDaily.isPending}
        onClick={() => {
          if (!today) return
          openDaily.mutate({ today })
          onNavigate?.()
        }}
      >
        <Sun /> Today's note
      </Button>

      <ul className="grid gap-0.5">
        <li>
          <NavItem
            icon={FileText}
            label="All notes"
            count={c?.all}
            active={view.kind === 'all' && !view.folderId && !view.tag}
            onClick={() => go({})}
          />
        </li>
        <li>
          <NavItem
            icon={Pin}
            label="Pinned"
            count={c?.pinned}
            active={view.kind === 'pinned'}
            onClick={() => go({ kind: 'pinned' })}
          />
        </li>
        <li>
          <NavItem
            icon={CalendarDays}
            label="Daily notes"
            count={c?.daily}
            active={view.kind === 'daily'}
            onClick={() => go({ kind: 'daily' })}
          />
        </li>
        <li>
          <Link
            href="/productivity/notes/graph"
            onClick={onNavigate}
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-muted-foreground outline-none hover:bg-muted/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Network className="size-4" aria-hidden /> Graph
          </Link>
        </li>
      </ul>

      <section aria-labelledby="folders-heading" className="grid gap-1">
        <div className="flex items-center justify-between px-2">
          <h2
            id="folders-heading"
            className="font-semibold text-muted-foreground text-xs uppercase tracking-wider"
          >
            Folders
          </h2>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => setNewFolderParent(null)}
            className="text-muted-foreground"
            aria-label="New folder"
          >
            <FolderPlus />
          </Button>
        </div>
        {newFolderParent !== undefined && (
          <form
            className="px-1"
            onSubmit={(e) => {
              e.preventDefault()
              const name = String(new FormData(e.currentTarget).get('name') ?? '').trim()
              if (name) folderActions.create.mutate({ name, parentId: newFolderParent })
              setNewFolderParent(undefined)
            }}
          >
            <Input
              name="name"
              autoFocus
              placeholder={newFolderParent ? 'Subfolder name' : 'Folder name'}
              aria-label="New folder name"
              className="h-8"
              onBlur={(e) =>
                e.currentTarget.value.trim()
                  ? e.currentTarget.form?.requestSubmit()
                  : setNewFolderParent(undefined)
              }
              onKeyDown={(e) => e.key === 'Escape' && setNewFolderParent(undefined)}
            />
          </form>
        )}
        <ul>
          {tree.map((node) => (
            <FolderRow
              key={node.id}
              node={node}
              depth={0}
              counts={c?.folders ?? {}}
              view={view}
              onSelect={(id) => go({ folderId: id })}
              onRequestNew={setNewFolderParent}
            />
          ))}
          {(c?.folders.none ?? 0) > 0 && tree.length > 0 && (
            <li>
              <NavItem
                icon={Folder}
                label="Unfiled"
                count={c?.folders.none}
                active={view.folderId === 'none'}
                onClick={() => go({ folderId: 'none' })}
              />
            </li>
          )}
        </ul>
        {tree.length === 0 && newFolderParent === undefined && (
          <p className="px-2 text-xs text-muted-foreground">No folders yet.</p>
        )}
      </section>

      {(tags.data?.length ?? 0) > 0 && (
        <section aria-labelledby="tags-heading" className="grid gap-1">
          <h2
            id="tags-heading"
            className="px-2 font-semibold text-muted-foreground text-xs uppercase tracking-wider"
          >
            Tags
          </h2>
          <ul>
            {visibleTags.map(({ tag, count }) => (
              <li key={tag}>
                <NavItem
                  icon={Hash}
                  label={tag}
                  count={count}
                  active={view.tag === tag}
                  onClick={() => go({ tag })}
                  trailing={
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => setRenamingTag(tag)}
                      className="mr-1 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 max-lg:opacity-100 [@media(hover:none)]:opacity-100"
                      aria-label={`Rename tag ${tag}`}
                    >
                      <MoreHorizontal />
                    </Button>
                  }
                />
              </li>
            ))}
          </ul>
          {(tags.data?.length ?? 0) > 8 && (
            <Button
              variant="link"
              size="xs"
              className="justify-start"
              onClick={() => setShowAllTags((v) => !v)}
            >
              {showAllTags ? 'Show fewer' : `Show all ${tags.data?.length}`}
            </Button>
          )}
        </section>
      )}

      <ul className="mt-auto grid gap-0.5 border-t pt-3">
        <li>
          <NavItem
            icon={Archive}
            label="Archive"
            count={c?.archived}
            active={view.kind === 'archived'}
            onClick={() => go({ kind: 'archived' })}
          />
        </li>
        <li>
          <NavItem
            icon={Trash2}
            label="Trash"
            count={c?.trashed}
            active={view.kind === 'trash'}
            onClick={() => go({ kind: 'trash' })}
          />
        </li>
        <li>
          <NavItem icon={Download} label="Export all" onClick={exportAll} />
        </li>
        <li>
          <NavItem icon={Upload} label="Import" onClick={() => fileRef.current?.click()} />
        </li>
      </ul>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) void importFile(file)
          e.target.value = ''
        }}
      />
      <TagRenameDialog tag={renamingTag} onClose={() => setRenamingTag(null)} />
    </nav>
  )
}
