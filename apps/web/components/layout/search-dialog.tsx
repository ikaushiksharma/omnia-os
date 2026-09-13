'use client'

import { type SearchCategory, type SearchReference, searchApi, tasksApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  BookOpen,
  CheckSquare,
  Clapperboard,
  Filter,
  Flame,
  Loader2,
  Mail,
  Search,
  Sparkles,
  X
} from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { toast } from 'sonner'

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

function TaskCard({ ref: r, onAction }: { ref: SearchReference; onAction: () => void }) {
  const queryClient = useQueryClient()
  const meta = (r.meta ?? {}) as TaskMeta

  const completeMutation = useMutation({
    mutationFn: () => {
      if (!meta.projectId) return Promise.reject(new Error('No projectId'))
      return tasksApi.updateTask(meta.projectId, r.id, {
        completedAt: new Date().toISOString()
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      toast.success('Task completed!')
      onAction()
    },
    onError: () => toast.error('Could not complete task')
  })

  const priorityColor: Record<string, string> = {
    high: 'text-red-400',
    medium: 'text-amber-400',
    low: 'text-emerald-400'
  }

  return (
    <div className="flex items-start gap-3 p-3 rounded-xl border border-border/50 bg-card/60 hover:bg-card/80 transition-colors group">
      <button
        type="button"
        onClick={() => completeMutation.mutate()}
        disabled={completeMutation.isPending || !!meta.completedAt}
        className="mt-0.5 shrink-0 w-4 h-4 rounded border border-border/70 hover:border-primary transition-colors disabled:opacity-40 flex items-center justify-center"
      >
        {(completeMutation.isPending || meta.completedAt) && (
          <div className="w-2 h-2 rounded-full bg-primary" />
        )}
      </button>
      <div className="flex-1 min-w-0">
        <p
          className={`text-sm font-medium truncate ${meta.completedAt ? 'line-through opacity-50' : ''}`}
        >
          {r.title}
        </p>
        {r.subtitle && (
          <p
            className={`text-xs mt-0.5 ${priorityColor[meta.priority ?? ''] ?? 'text-muted-foreground'}`}
          >
            {r.subtitle}
          </p>
        )}
        {meta.dueDate && (
          <p className="text-xs text-muted-foreground/70 mt-0.5">
            Due: {new Date(meta.dueDate).toLocaleDateString()}
          </p>
        )}
      </div>
      {meta.isUrgent && (
        <span className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-red-500/20 text-red-400">
          URGENT
        </span>
      )}
    </div>
  )
}

function EmailCard({ ref: r }: { ref: SearchReference }) {
  const meta = (r.meta ?? {}) as EmailMeta
  const urgencyColor: Record<string, string> = {
    urgent: 'text-red-400',
    normal: 'text-muted-foreground',
    low: 'text-emerald-400'
  }

  return (
    <div className="flex flex-col gap-1 p-3 rounded-xl border border-border/50 bg-card/60 hover:bg-card/80 transition-colors">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium truncate flex-1">{r.title}</p>
        {meta.urgency && (
          <span
            className={`shrink-0 text-[10px] font-semibold ${urgencyColor[meta.urgency] ?? ''}`}
          >
            {meta.urgency.toUpperCase()}
          </span>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{r.subtitle}</p>
      {meta.snippet && (
        <p className="text-xs text-muted-foreground/60 line-clamp-2 mt-0.5">{meta.snippet}</p>
      )}
    </div>
  )
}

function NoteCard({ ref: r, onNavigate }: { ref: SearchReference; onNavigate: () => void }) {
  const meta = (r.meta ?? {}) as NoteMeta
  return (
    <Link
      href={`/productivity/notes/${r.id}`}
      onClick={onNavigate}
      className="flex flex-col gap-1 p-3 rounded-xl border border-border/50 bg-card/60 hover:bg-card/80 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <p className="text-sm font-medium truncate">{r.title}</p>
      {(meta.tags?.length ?? 0) > 0 && (
        <div className="flex flex-wrap gap-1 mt-0.5">
          {(meta.tags ?? []).map((tag) => (
            <span
              key={tag}
              className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/15 text-primary font-medium"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}
    </Link>
  )
}

function MovieCard({ ref: r, onAdded }: { ref: SearchReference; onAdded: () => void }) {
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
      toast.success(`"${r.title}" added to watchlist!`)
      onAdded()
    },
    onError: () => toast.error('Could not add to watchlist')
  })

  return (
    <div className="flex items-start gap-3 p-3 rounded-xl border border-border/50 bg-card/60 hover:bg-card/80 transition-colors group">
      {meta.posterUrl ? (
        <img
          src={meta.posterUrl}
          alt={r.title}
          className="shrink-0 w-10 h-14 rounded-lg object-cover"
        />
      ) : (
        <div className="shrink-0 w-10 h-14 rounded-lg bg-muted flex items-center justify-center">
          <Clapperboard className="w-4 h-4 text-muted-foreground" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{r.title}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{r.subtitle}</p>
        {meta.releaseDate && (
          <p className="text-xs text-muted-foreground/60 mt-0.5">{meta.releaseDate.slice(0, 4)}</p>
        )}
      </div>
      {meta.fromSearch && (
        <button
          type="button"
          onClick={() => addMutation.mutate()}
          disabled={addMutation.isPending || addMutation.isSuccess}
          className="shrink-0 mt-1 w-7 h-7 rounded-full flex items-center justify-center bg-primary/20 hover:bg-primary/40 transition-colors disabled:opacity-40 text-primary text-lg font-bold"
          title="Add to watchlist"
        >
          {addMutation.isPending ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : addMutation.isSuccess ? (
            '✓'
          ) : (
            '+'
          )}
        </button>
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
      onClick={onNavigate}
      className="flex flex-col gap-2 p-3 rounded-xl border border-border/50 bg-card/60 hover:bg-card/80 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium truncate flex-1">{r.title}</p>
        <span className="text-xs text-muted-foreground">{r.subtitle}</span>
      </div>
      {recent.length > 0 && (
        <div className="flex gap-1">
          {recent.map((log) => {
            const color = HABIT_STATUS_CLASS[log.status] ?? 'bg-muted'
            return (
              <div
                key={log.date}
                className={`w-3.5 h-3.5 rounded-sm ${color} opacity-80`}
                title={`${log.date}: ${log.status}`}
              />
            )
          })}
        </div>
      )}
    </Link>
  )
}

// ──────────────────────────────────────────────────────────────────────────
// Markdown renderer (simple, no deps)
// ──────────────────────────────────────────────────────────────────────────

function SimpleMarkdown({ content }: { content: string }) {
  const lines = content.split('\n')

  return (
    <div className="text-sm leading-relaxed space-y-1.5">
      {lines.map((line, i) => {
        const rendered = line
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
              // biome-ignore lint/security/noDangerouslySetInnerHtml: markdown-like rendering with controlled content
              dangerouslySetInnerHTML={{ __html: rendered.replace(/^### /, '') }}
            />
          )
        }
        if (line.startsWith('## ')) {
          return (
            <h2
              key={i}
              className="font-semibold text-lg mt-3 mb-1"
              // biome-ignore lint/security/noDangerouslySetInnerHtml: markdown-like rendering with controlled content
              dangerouslySetInnerHTML={{ __html: rendered.replace(/^## /, '') }}
            />
          )
        }
        if (line.startsWith('# ')) {
          return (
            <h1
              key={i}
              className="font-bold text-xl mt-3 mb-1"
              // biome-ignore lint/security/noDangerouslySetInnerHtml: markdown-like rendering with controlled content
              dangerouslySetInnerHTML={{ __html: rendered.replace(/^# /, '') }}
            />
          )
        }
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <li
              key={i}
              className="ml-4 list-disc"
              // biome-ignore lint/security/noDangerouslySetInnerHtml: markdown-like rendering with controlled content
              dangerouslySetInnerHTML={{ __html: rendered.replace(/^[-*] /, '') }}
            />
          )
        }
        if (line === '') return <br key={i} />
        // biome-ignore lint/security/noDangerouslySetInnerHtml: markdown-like rendering with controlled content
        return <p key={i} dangerouslySetInnerHTML={{ __html: rendered }} />
      })}
    </div>
  )
}

// ──────────────────────────────────────────────────────────────────────────
// Main Dialog
// ──────────────────────────────────────────────────────────────────────────

export function SearchDialog() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<SearchCategory>('all')
  const inputRef = useRef<HTMLInputElement>(null)

  const {
    mutate: ask,
    data,
    isPending,
    reset
  } = useMutation({
    mutationFn: () => searchApi.ask(query.trim(), category),
    onError: () => toast.error('Search failed. Please try again.')
  })

  // Keyboard shortcut to open
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setOpen((prev) => !prev)
      }
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  // Focus input when dialog opens
  useEffect(() => {
    if (open) {
      reset()
      setTimeout(() => inputRef.current?.focus(), 60)
    }
  }, [open, reset])

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault()
      if (!query.trim()) return
      ask()
    },
    [query, ask]
  )

  const close = useCallback(() => {
    setOpen(false)
    setQuery('')
    reset()
  }, [reset])

  if (!open) {
    return (
      <Button
        id="search-trigger"
        variant="outline"
        size="icon"
        onClick={() => setOpen(true)}
        className="relative"
        title="AI Search (⌘K)"
      >
        <Search className="h-4 w-4" />
      </Button>
    )
  }

  const dialog = (
    // Backdrop
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 px-4">
      {/* Blur backdrop + accessible dismiss button */}
      <button
        type="button"
        aria-label="Close search"
        className="absolute inset-0 bg-background/60 backdrop-blur-sm cursor-default"
        onClick={close}
      />

      {/* Dialog panel */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="AI Search"
        className="relative w-full max-w-2xl glass-tier-3 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        style={{ maxHeight: 'calc(100dvh - 8rem)' }}
      >
        {/* ── Header / Search Bar ── */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-3 px-4 py-3 border-b border-border/50"
        >
          <Search className="shrink-0 w-4 h-4 text-muted-foreground" />
          <input
            ref={inputRef}
            id="ai-search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask anything about your tasks, emails, habits…"
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground/60"
          />
          {isPending ? (
            <Loader2 className="shrink-0 w-4 h-4 text-primary animate-spin" />
          ) : (
            <button
              type="submit"
              disabled={!query.trim()}
              className="shrink-0 px-3 py-1 rounded-lg text-xs font-medium bg-primary/20 text-primary hover:bg-primary/30 transition-colors disabled:opacity-40"
            >
              Ask ↵
            </button>
          )}
          <button
            type="button"
            onClick={close}
            className="shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </form>

        {/* ── Category filters ── */}
        <div className="flex items-center gap-1.5 px-4 py-2 border-b border-border/30 overflow-x-auto scrollbar-hide">
          <Filter className="shrink-0 w-3 h-3 text-muted-foreground/60" />
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon
            const active = category === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-all ${
                  active
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'bg-muted/40 text-muted-foreground hover:bg-muted/70 hover:text-foreground'
                }`}
              >
                <Icon className="w-3 h-3" />
                {cat.label}
              </button>
            )
          })}
        </div>

        {/* ── Body ── */}
        <div className="flex-1 overflow-y-auto">
          {/* Loading skeleton */}
          {isPending && (
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-2 text-sm text-primary">
                <Sparkles className="w-4 h-4 animate-pulse" />
                <span className="animate-pulse">Thinking…</span>
              </div>
              {[1, 2, 3].map((n) => (
                <div key={n} className="space-y-2">
                  <div className="h-3 bg-muted/60 rounded-full animate-pulse w-3/4" />
                  <div className="h-3 bg-muted/40 rounded-full animate-pulse w-1/2" />
                </div>
              ))}
            </div>
          )}

          {/* Empty / pre-search state */}
          {!isPending && !data && (
            <div className="flex flex-col items-center justify-center py-12 gap-4 text-center">
              <div
                className="w-14 h-14 rounded-2xl glass-tier-2 flex items-center justify-center"
                style={{ boxShadow: '0 0 30px -8px var(--primary)' }}
              >
                <Sparkles className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium">Your AI Assistant</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Ask about tasks, emails, notes, habits, or watchlist
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 max-w-sm">
                {[
                  'What tasks are due this week?',
                  'Do I have urgent emails?',
                  'Which habits did I miss yesterday?',
                  'Recommend sci-fi movies for my watchlist'
                ].map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => {
                      setQuery(suggestion)
                      setTimeout(() => inputRef.current?.focus(), 10)
                    }}
                    className="px-3 py-1.5 rounded-full text-xs border border-border/50 bg-muted/30 hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Results */}
          {!isPending && data && (
            <div className="flex flex-col lg:flex-row gap-0 lg:divide-x divide-border/30 h-full">
              {/* Answer panel */}
              <div className="flex-1 p-5 overflow-y-auto">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center">
                    <Sparkles className="w-3 h-3 text-primary" />
                  </div>
                  <span className="text-xs font-semibold text-primary uppercase tracking-wide">
                    AI Answer
                  </span>
                </div>
                <SimpleMarkdown content={data.answer} />
              </div>

              {/* References panel */}
              {data.references.length > 0 && (
                <div className="w-full lg:w-72 p-4 overflow-y-auto space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                    References ({data.references.length})
                  </p>
                  {data.references.map((ref) => {
                    if (ref.type === 'task')
                      return (
                        <TaskCard
                          key={`${ref.type}:${ref.id}`}
                          ref={ref}
                          onAction={() => reset()}
                        />
                      )
                    if (ref.type === 'email')
                      return <EmailCard key={`${ref.type}:${ref.id}`} ref={ref} />
                    if (ref.type === 'note')
                      return <NoteCard key={`${ref.type}:${ref.id}`} ref={ref} onNavigate={close} />
                    if (ref.type === 'movie')
                      return (
                        <MovieCard key={`${ref.type}:${ref.id}`} ref={ref} onAdded={() => {}} />
                      )
                    if (ref.type === 'habit')
                      return (
                        <HabitCard key={`${ref.type}:${ref.id}`} ref={ref} onNavigate={close} />
                      )
                    return null
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Footer hint ── */}
        <div className="px-4 py-2 border-t border-border/30 flex items-center justify-between">
          <span className="text-[10px] text-muted-foreground/60">Powered by Gemini 2.5 Flash</span>
          <div className="flex items-center gap-2 text-[10px] text-muted-foreground/60">
            <kbd className="px-1.5 py-0.5 rounded border border-border/50 font-mono">⌘K</kbd>
            <span>to toggle</span>
            <kbd className="px-1.5 py-0.5 rounded border border-border/50 font-mono">Esc</kbd>
            <span>to close</span>
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <>
      {/* The trigger button is still rendered outside the portal for layout */}
      <Button
        id="search-trigger"
        variant="outline"
        size="icon"
        onClick={() => setOpen(true)}
        className="relative"
        title="AI Search (⌘K)"
      >
        <Search className="h-4 w-4" />
      </Button>
      {typeof document !== 'undefined' && createPortal(dialog, document.body)}
    </>
  )
}
