'use client'

import type { DashboardData } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Skeleton } from '@repo/ui/components/skeleton'
import { ArrowRight, FileText, NotebookPen, Plus, Sun } from 'lucide-react'
import Link from 'next/link'
import { useCreateNote, useOpenDailyNote } from '@/components/productivity/notes/use-note-actions'
import { useToday } from '@/lib/hooks/use-today'
import { CardHead, DashCard, EmptyState } from './shared'

function relativeDay(iso: string) {
  const date = new Date(iso)
  const diffDays = Math.floor((Date.now() - date.getTime()) / 86_400_000)
  if (diffDays <= 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays} days ago`
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function NotesCard({
  notes,
  loading
}: {
  notes?: DashboardData['notes']
  loading: boolean
}) {
  const recent = notes?.recent ?? []
  const today = useToday()
  const daily = useOpenDailyNote()
  const create = useCreateNote()

  return (
    <DashCard className="min-h-[280px]">
      <CardHead
        title="Recent notes"
        description={notes ? `${notes.total} in your library` : 'Loading notes…'}
        icon={NotebookPen}
        action={
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="size-7"
              aria-label="Open today’s note"
              title="Today’s note"
              disabled={!today || daily.isPending}
              onClick={() => today && daily.mutate({ today })}
            >
              <Sun className="size-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-7"
              aria-label="New note"
              title="New note"
              disabled={create.isPending}
              onClick={() => create.mutate({})}
            >
              <Plus className="size-3.5" />
            </Button>
            <Button variant="ghost" size="sm" asChild className="h-7 px-2 text-xs">
              <Link href="/productivity/notes">
                All <ArrowRight className="size-3" />
              </Link>
            </Button>
          </div>
        }
      />

      {loading ? (
        <div className="space-y-2 px-5 pb-5">
          {['a', 'b', 'c'].map((key) => (
            <Skeleton key={key} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      ) : recent.length === 0 ? (
        <EmptyState
          icon={FileText}
          message="No notes yet."
          action={
            <Button
              variant="outline"
              size="sm"
              className="mt-1 h-8 rounded-lg text-xs"
              onClick={() => create.mutate({})}
            >
              Write your first note
            </Button>
          }
        />
      ) : (
        <ul className="flex-1 space-y-0.5 px-2 pb-4">
          {recent.map((note) => (
            <li key={note.id}>
              <Link
                href={`/productivity/notes/${note.id}`}
                className="group block rounded-xl px-3 py-2.5 transition-colors hover:bg-accent/50"
              >
                <p className="truncate font-medium text-sm transition-colors group-hover:text-primary">
                  {note.title || 'Untitled'}
                </p>
                <div className="mt-0.5 flex items-center gap-2">
                  <span className="shrink-0 text-[11px] text-muted-foreground">
                    {relativeDay(note.updatedAt)}
                  </span>
                  {note.tags.slice(0, 2).map((tag) => (
                    <span
                      key={tag}
                      className="truncate rounded bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </DashCard>
  )
}
