'use client'

import { type SearchCategory, type SearchReference, searchApi } from '@repo/api-client'
import { dueDay } from '@repo/core'
import { Button } from '@repo/ui/components/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle
} from '@repo/ui/components/dialog'
import { ErrorState } from '@repo/ui/components/state'
import { cn } from '@repo/ui/lib/utils'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  BookOpen,
  Check,
  CheckSquare,
  Clapperboard,
  CornerDownLeft,
  Flame,
  Loader2,
  Mail,
  Plus,
  Search,
  Sparkles,
  X
} from 'lucide-react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { toast } from 'sonner'
import { dayLabel } from '@/components/productivity/todo/task-views'
import { useSaveTasks } from '@/components/productivity/todo/use-tasks'
import { useToday } from '@/lib/hooks/use-today'
import { moveFocus, SearchActions } from './search-actions'

// Loaded on first use: this dialog is on every page and the form is large.
const HabitSheet = dynamic(() =>
  import('@/components/lifestyle/habit-tracker/habit-sheet').then((m) => m.HabitSheet)
)

// ──────────────────────────────────────────────────────────────────────────
// Types
// ──────────────────────────────────────────────────────────────────────────

interface Category {
  id: SearchCategory
  label: string
  icon: React.ElementType
}

interface TaskMeta {
  projectId?: string
  priority?: string
  dueDate?: string
  isUrgent?: boolean
  isImportant?: boolean
  completedAt?: string | null
  labels?: string[]
}

interface EmailMeta {
  fromEmail?: string
  date?: string
  isRead?: boolean
  urgency?: string
  aiCategory?: string
  snippet?: string
}

interface NoteMeta {
  updatedAt?: string
  tags?: string[]
}

interface MovieMeta {
  tmdbId?: number
  mediaType?: string
  posterUrl?: string | null
  backdropUrl?: string | null
  voteAverage?: number
  voteCount?: number
  popularity?: number
  releaseDate?: string | null
  originalLanguage?: string
  adult?: boolean
  genreIds?: number[]
  overview?: string
  fromSearch?: boolean
}

interface HabitMeta {
  frequencyType?: string
  timeOfDay?: string
  logs?: { status: string; date: string }[]
}

const CATEGORIES: Category[] = [
  { id: 'all', label: 'All', icon: Sparkles },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'emails', label: 'Emails', icon: Mail },
  { id: 'notes', label: 'Notes', icon: BookOpen },
  { id: 'lifestyle', label: 'Lifestyle', icon: Flame }
]

// ──────────────────────────────────────────────────────────────────────────
// Reference Card sub-components
// ──────────────────────────────────────────────────────────────────────────

const cardClass =
  'flex rounded-lg border bg-card p-3 transition-colors hover:bg-muted/60 outline-none focus-visible:ring-2 focus-visible:ring-ring'

const PRIORITY_TEXT: Record<string, string> = {
  high: 'text-destructive',
  medium: 'text-warning',
  low: 'text-success'
}

function TaskCard({ ref: r }: { ref: SearchReference }) {
  const meta = (r.meta ?? {}) as TaskMeta
  const today = useToday()
  const save = useSaveTasks()
  const [done, setDone] = useState(!!meta.completedAt)

  function toggle() {
    if (!meta.projectId) return
    setDone(!done)
    save.mutate(
      {
        tasks: [{ id: r.id, projectId: meta.projectId }],
        data: { completedAt: done ? null : new Date().toISOString() }
      },
      { onError: () => setDone(done) }
    )
  }

  return (
    <div className={cn(cardClass, 'items-start gap-3')}>
      {/* biome-ignore lint/a11y/useSemanticElements: styled as a checkbox */}
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={`Complete ${r.title}`}
        onClick={toggle}
        className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border border-input text-primary-foreground transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-checked:border-primary aria-checked:bg-primary"
      >
        {done && <Check className="size-3" aria-hidden />}
      </button>
      <div className="min-w-0 flex-1">
        <p className={cn('truncate text-sm font-medium', done && 'line-through opacity-60')}>
          {r.title}
        </p>
        {r.subtitle && (
          <p
            className={cn(
              'mt-0.5 text-xs',
              PRIORITY_TEXT[meta.priority ?? ''] ?? 'text-muted-foreground'
            )}
          >
            {r.subtitle}
          </p>
        )}
        {meta.dueDate && today && (
          <p className="mt-0.5 text-xs text-muted-foreground">
            Due {dayLabel(dueDay(meta.dueDate), today)}
          </p>
        )}
      </div>
      {meta.isUrgent && (
        <span className="shrink-0 rounded-full bg-destructive/10 px-1.5 py-0.5 text-xs font-medium text-destructive">
          Urgent
        </span>
      )}
    </div>
  )
}

const URGENCY_TEXT: Record<string, string> = {
  urgent: 'text-destructive',
  normal: 'text-muted-foreground',
  low: 'text-success'
}

function EmailCard({ ref: r, onNavigate }: { ref: SearchReference; onNavigate: () => void }) {
  const meta = (r.meta ?? {}) as EmailMeta

  // References carry the message id, not the thread id, so this opens the inbox.
  return (
    <Link
      href="/communications/emails"
      onClick={onNavigate}
      className={cn(cardClass, 'flex-col gap-1')}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="flex-1 truncate text-sm font-medium">{r.title}</p>
        {meta.urgency && meta.urgency !== 'normal' && (
          <span
            className={cn('shrink-0 text-xs font-medium capitalize', URGENCY_TEXT[meta.urgency])}
          >
            {meta.urgency}
          </span>
        )}
      </div>
      <p className="truncate text-xs text-muted-foreground">{r.subtitle}</p>
      {meta.snippet && (
        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{meta.snippet}</p>
      )}
    </Link>
  )
}

function NoteCard({ ref: r, onNavigate }: { ref: SearchReference; onNavigate: () => void }) {
  const meta = (r.meta ?? {}) as NoteMeta
  return (
    <Link
      href={`/productivity/notes/${r.id}`}
      onClick={onNavigate}
      className={cn(cardClass, 'flex-col gap-1')}
    >
      <p className="truncate text-sm font-medium">{r.title}</p>
      {(meta.tags?.length ?? 0) > 0 && (
        <div className="mt-0.5 flex flex-wrap gap-1">
          {(meta.tags ?? []).map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-muted px-1.5 py-0.5 text-xs text-muted-foreground"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}
    </Link>
  )
}

function MovieCard({ ref: r }: { ref: SearchReference }) {
  const meta = (r.meta ?? {}) as MovieMeta
  const queryClient = useQueryClient()

  const addMutation = useMutation({
    mutationFn: () =>
      import('@repo/api-client').then(({ watchlistApi }) =>
        watchlistApi.add({
          tmdbId: meta.tmdbId ?? 0,
          mediaType: (meta.mediaType ?? 'movie') as 'movie' | 'tv',
          title: r.title,
          overview: meta.overview ?? '',
          posterUrl: meta.posterUrl ?? null,
          backdropUrl: meta.backdropUrl ?? null,
          voteAverage: meta.voteAverage ?? 0,
          voteCount: meta.voteCount ?? 0,
          popularity: meta.popularity ?? 0,
          releaseDate: meta.releaseDate ?? null,
          originalLanguage: meta.originalLanguage ?? 'en',
          adult: meta.adult ?? false,
          genreIds: meta.genreIds ?? []
        })
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['watchlist'] })
      toast.success(`Added "${r.title}" to your watchlist`)
    },
    onError: () => toast.error('Could not add to watchlist')
  })

  return (
    <div className={cn(cardClass, 'items-start gap-3')}>
      {meta.posterUrl ? (
        // biome-ignore lint/performance/noImgElement: remote TMDB posters, sized by CSS
        <img src={meta.posterUrl} alt="" className="h-14 w-10 shrink-0 rounded-md object-cover" />
      ) : (
        <div className="flex h-14 w-10 shrink-0 items-center justify-center rounded-md bg-muted">
          <Clapperboard className="size-4 text-muted-foreground" aria-hidden />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{r.title}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{r.subtitle}</p>
        {meta.releaseDate && (
          <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
            {meta.releaseDate.slice(0, 4)}
          </p>
        )}
      </div>
      {meta.fromSearch && (
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => addMutation.mutate()}
          disabled={addMutation.isPending || addMutation.isSuccess}
          aria-label={
            addMutation.isSuccess
              ? `${r.title} is on your watchlist`
              : `Add ${r.title} to watchlist`
          }
          className="shrink-0"
        >
          {addMutation.isPending ? (
            <Loader2 className="animate-spin" aria-hidden />
          ) : addMutation.isSuccess ? (
            <Check aria-hidden />
          ) : (
            <Plus aria-hidden />
          )}
        </Button>
      )}
    </div>
  )
}

const HABIT_STATUS_CLASS: Record<string, string> = {
  completed: 'bg-[var(--viz-good)]',
  partial: 'bg-[var(--viz-warning)]',
  missed: 'bg-[var(--viz-critical)]',
  skipped: 'border border-dashed border-[var(--viz-muted)]'
}

function HabitCard({ ref: r, onNavigate }: { ref: SearchReference; onNavigate: () => void }) {
  const meta = (r.meta ?? {}) as HabitMeta
  const logs = meta.logs ?? []
  const recent = logs.slice(0, 7).reverse()

  return (
    <Link
      href={`/lifestyle/habit-tracker/${r.id}`}
      prefetch
      onClick={onNavigate}
      className={cn(cardClass, 'flex-col gap-2')}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="flex-1 truncate text-sm font-medium">{r.title}</p>
        <span className="text-xs text-muted-foreground">{r.subtitle}</span>
      </div>
      {recent.length > 0 && (
        <div className="flex gap-1" aria-hidden>
          {recent.map((log) => (
            <div
              key={log.date}
              className={cn('size-3.5 rounded-sm', HABIT_STATUS_CLASS[log.status] ?? 'bg-muted')}
              title={`${log.date}: ${log.status}`}
            />
          ))}
        </div>
      )}
    </Link>
  )
}

// ──────────────────────────────────────────────────────────────────────────
// Markdown renderer (simple, no deps)
// ──────────────────────────────────────────────────────────────────────────

/** The answer is model output, so escape it before the few inline tags below are added. */
function escapeHtml(text: string) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function SimpleMarkdown({ content }: { content: string }) {
  // Lines of one answer never reorder, so their position is a stable key.
  const lines = content.split('\n').map((text, index) => ({ text, key: `line-${index}` }))

  return (
    <div className="text-sm leading-relaxed space-y-1.5">
      {lines.map(({ text: line, key: i }) => {
        const rendered = escapeHtml(line)
          .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
          .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
          .replace(/\*(.+?)\*/g, '<em>$1</em>')
          .replace(
            /`(.+?)`/g,
            '<code class="px-1 py-0.5 rounded bg-muted text-xs font-mono">$1</code>'
          )

        if (line.startsWith('### ')) {
          return (
            <h3
              key={i}
              className="font-semibold text-base mt-3 mb-1"
              dangerouslySetInnerHTML={{ __html: rendered.replace(/^### /, '') }}
            />
          )
        }
        if (line.startsWith('## ')) {
          return (
            <h2
              key={i}
              className="font-semibold text-lg mt-3 mb-1"
              dangerouslySetInnerHTML={{ __html: rendered.replace(/^## /, '') }}
            />
          )
        }
        if (line.startsWith('# ')) {
          return (
            <h1
              key={i}
              className="font-bold text-xl mt-3 mb-1"
              dangerouslySetInnerHTML={{ __html: rendered.replace(/^# /, '') }}
            />
          )
        }
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <li
              key={i}
              className="ml-4 list-disc"
              dangerouslySetInnerHTML={{ __html: rendered.replace(/^[-*] /, '') }}
            />
          )
        }
        if (line === '') return <br key={i} />
        return <p key={i} dangerouslySetInnerHTML={{ __html: rendered }} />
      })}
    </div>
  )
}

// ──────────────────────────────────────────────────────────────────────────
// Platform-aware shortcut hint
// ──────────────────────────────────────────────────────────────────────────

const noopSubscribe = () => () => {}

/** `null` until mounted, so the server never guesses the wrong platform. */
function useShortcutLabel(): string | null {
  return useSyncExternalStore(
    noopSubscribe,
    () =>
      /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent) ? '⌘K' : 'Ctrl K',
    () => null
  )
}

const SUGGESTIONS = [
  'What tasks are due this week?',
  'Do I have urgent emails?',
  'Which habits did I miss yesterday?',
  'Recommend sci-fi movies for my watchlist'
]

// ──────────────────────────────────────────────────────────────────────────
// Main Dialog
// ──────────────────────────────────────────────────────────────────────────

export function SearchDialog() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<SearchCategory>('all')
  /** `null` until first opened. */
  const [newHabit, setNewHabit] = useState<boolean | null>(null)
  const today = useToday()
  const inputRef = useRef<HTMLInputElement>(null)
  const shortcut = useShortcutLabel()

  const {
    mutate: ask,
    data,
    isPending,
    isError,
    reset
  } = useMutation({
    mutationFn: () => searchApi.ask(query.trim(), category),
    onError: () => toast.error('Search failed. Please try again.')
  })

  // Cmd/Ctrl+K toggles search, unless a rich-text editor already owns the shortcut there.
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return
      if (e.key.toLowerCase() !== 'k' || e.defaultPrevented) return
      const target = e.target as HTMLElement | null
      if (target?.isContentEditable) return
      e.preventDefault()
      setOpen((prev) => !prev)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const clear = useCallback(() => {
    setQuery('')
    reset()
  }, [reset])

  const onOpenChange = useCallback(
    (next: boolean) => {
      setOpen(next)
      if (!next) clear()
    },
    [clear]
  )

  const close = useCallback(() => onOpenChange(false), [onOpenChange])

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault()
      if (!query.trim() || isPending) return
      ask()
    },
    [query, ask, isPending]
  )

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hidden h-8 w-full max-w-sm min-w-0 flex-1 items-center gap-2 rounded-lg border border-transparent bg-muted/70 px-2.5 text-left text-sm text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring sm:flex"
      >
        <Search className="size-4 shrink-0" aria-hidden />
        <span className="flex-1 truncate">Search or ask…</span>
        {shortcut && (
          <kbd className="pointer-events-none shrink-0 rounded border bg-card px-1.5 font-mono text-xs leading-5 text-muted-foreground">
            {shortcut}
          </kbd>
        )}
      </button>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => setOpen(true)}
        aria-label="Search or ask"
        className="text-muted-foreground sm:hidden"
      >
        <Search aria-hidden />
      </Button>

      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          showCloseButton={false}
          motion="none"
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            inputRef.current?.focus()
          }}
          onKeyDown={moveFocus}
          onEscapeKeyDown={(event) => {
            // First Esc clears a query or answer; the next one closes.
            if (query || data || isError) {
              event.preventDefault()
              clear()
              inputRef.current?.focus()
            }
          }}
          className="flex flex-col gap-0 overflow-hidden p-0 sm:top-[12vh] sm:max-h-[min(720px,80dvh)] sm:max-w-2xl sm:translate-y-0"
        >
          <DialogTitle className="sr-only">Search and ask</DialogTitle>
          <DialogDescription className="sr-only">
            Ask a question about your tasks, emails, notes, habits or watchlist.
          </DialogDescription>

          {/* Search bar */}
          <form onSubmit={handleSubmit} className="flex items-center gap-2 border-b px-3 py-2.5">
            <Search className="ml-1 size-4 shrink-0 text-muted-foreground" aria-hidden />
            <input
              ref={inputRef}
              data-stop
              id="ai-search-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask anything, or type a task to add…"
              aria-label="Search or ask"
              autoComplete="off"
              className="h-9 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-sm"
            />
            <Button type="submit" size="sm" disabled={!query.trim() || isPending}>
              {isPending ? (
                <Loader2 className="animate-spin" aria-hidden />
              ) : (
                <CornerDownLeft aria-hidden />
              )}
              Ask
            </Button>
            <DialogClose asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Close search"
                className="text-muted-foreground"
              >
                <X aria-hidden />
              </Button>
            </DialogClose>
          </form>

          {/* Category filters */}
          <fieldset className="flex items-center gap-1.5 overflow-x-auto border-b px-3 py-2 scrollbar-hide">
            <legend className="sr-only">Search in</legend>
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon
              const active = category === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategory(cat.id)}
                  className={cn(
                    'flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  <Icon className="size-3.5" aria-hidden />
                  {cat.label}
                </button>
              )
            })}
          </fieldset>

          {/* Body: the only scroll container */}
          <div className="min-h-0 flex-1 overflow-y-auto" aria-live="polite" aria-busy={isPending}>
            {isPending && (
              <div className="space-y-4 p-5" role="status">
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin text-primary" aria-hidden />
                  Thinking…
                </p>
                {[1, 2, 3].map((n) => (
                  <div key={n} className="space-y-2" aria-hidden>
                    <div className="h-3 w-3/4 animate-pulse rounded-full bg-muted" />
                    <div className="h-3 w-1/2 animate-pulse rounded-full bg-muted" />
                  </div>
                ))}
              </div>
            )}

            {!isPending && isError && !data && (
              <ErrorState
                title="Search failed"
                description="Something went wrong while answering. Try again."
                onRetry={() => ask()}
              />
            )}

            {!isPending && !isError && !data && (
              <>
                <SearchActions
                  query={query}
                  onAsk={ask}
                  onNewHabit={() => setNewHabit(true)}
                  onDone={close}
                />
                {!query.trim() && (
                  <div className="border-t p-4">
                    <p className="mb-3 text-xs font-medium text-muted-foreground">
                      Or ask about your workspace
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {SUGGESTIONS.map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          onClick={() => {
                            setQuery(suggestion)
                            inputRef.current?.focus()
                          }}
                          className="rounded-md border bg-card px-2.5 py-1.5 text-left text-xs text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

            {!isPending && data && (
              <div className="flex flex-col">
                <section aria-label="Answer" className="p-5">
                  <p className="mb-3 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <Sparkles className="size-3.5 text-primary" aria-hidden />
                    Answer
                  </p>
                  <SimpleMarkdown content={data.answer} />
                </section>

                {data.references.length > 0 && (
                  <section aria-label="References" className="border-t p-4">
                    <p className="mb-3 text-xs font-medium text-muted-foreground tabular-nums">
                      References ({data.references.length})
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {data.references.map((ref) => {
                        const key = `${ref.type}:${ref.id}`
                        if (ref.type === 'task') return <TaskCard key={key} ref={ref} />
                        if (ref.type === 'email')
                          return <EmailCard key={key} ref={ref} onNavigate={close} />
                        if (ref.type === 'note')
                          return <NoteCard key={key} ref={ref} onNavigate={close} />
                        if (ref.type === 'movie') return <MovieCard key={key} ref={ref} />
                        if (ref.type === 'habit')
                          return <HabitCard key={key} ref={ref} onNavigate={close} />
                        return null
                      })}
                    </div>
                  </section>
                )}
              </div>
            )}
          </div>

          {/* Footer hint */}
          <div className="hidden items-center justify-between border-t px-4 py-2 text-xs text-muted-foreground sm:flex">
            <span>Powered by Gemini 3.8 Flash</span>
            <div className="flex items-center gap-2">
              {shortcut && (
                <>
                  <kbd className="rounded border px-1.5 font-mono leading-5">{shortcut}</kbd>
                  <span>to toggle</span>
                </>
              )}
              <kbd className="rounded border px-1.5 font-mono leading-5">Esc</kbd>
              <span>to clear or close</span>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {newHabit !== null && today && (
        <HabitSheet open={newHabit} onOpenChange={setNewHabit} today={today} />
      )}
    </>
  )
}
