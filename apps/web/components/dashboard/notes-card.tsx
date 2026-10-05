'use client'

import type { DashboardData } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Skeleton } from '@repo/ui/components/skeleton'
import { ArrowRight, FileText, NotebookPen, Plus, Sun } from 'lucide-react'
import Link from 'next/link'
import { useCreateNote, useOpenDailyNote } from '@/components/productivity/notes/use-note-actions'
import { useToday } from '@/lib/hooks/use-today'
import { CardError, CardHead, DashCard, EmptyState } from './shared'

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
  loading,
  error,
  onRetry
}: {
  notes?: DashboardData['notes']
  loading: boolean
  error: boolean
  onRetry: () => void
}) {
  const recent = notes?.recent ?? []
  const today = useToday()
  const daily = useOpenDailyNote()
  const create = useCreateNote()

  return (
    <DashCard className="min-h-[280px]">
      <CardHead
        title="Recent notes"
        description={
          notes ? `${notes.total} in your library` : error ? 'Notes unavailable' : 'Loading notes…'
        }
        icon={NotebookPen}
        action={
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Open today’s note"
              title="Today’s note"
              disabled={!today || daily.isPending}
              onClick={() => today && daily.mutate({ today })}
            >
              <Sun aria-hidden />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="New note"
              title="New note"
              disabled={create.isPending}
              onClick={() => create.mutate({})}
            >
              <Plus aria-hidden />
            </Button>
            <Button variant="ghost" size="xs" asChild>
              <Link href="/productivity/notes">
                All <ArrowRight aria-hidden />
              </Link>
            </Button>
          </div>
        }
      />

      {loading ? (
        <div className="space-y-2 px-5 pb-5">
          {['a', 'b', 'c'].map((key) => (
            <Skeleton key={key} className="h-12 w-full rounded-lg" />
          ))}
        </div>
      ) : error ? (
        <CardError onRetry={onRetry} />
      ) : recent.length === 0 ? (
        <EmptyState
          icon={FileText}
          message="No notes yet."
          action={
            <Button
              variant="outline"
              size="sm"
              disabled={create.isPending}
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
                className="group block rounded-lg px-3 py-2.5 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <p className="truncate font-medium text-sm">{note.title || 'Untitled'}</p>
                <div className="mt-0.5 flex items-center gap-2">
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {relativeDay(note.updatedAt)}
                  </span>
                  {note.tags.slice(0, 2).map((tag) => (
                    <span
                      key={tag}
                      className="truncate rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground"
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
