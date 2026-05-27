'use client'

import { type EmailMessage, type EmailSummary, type EmailThread, emailApi } from '@repo/api-client'
import { cn } from '@repo/ui/lib/utils'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Mail, MailOpen, PenSquare, RefreshCw, Sparkles, Star, X } from 'lucide-react'
import React, { useCallback, useState } from 'react'

// ─── Urgency Badge ────────────────────────────────────────────────────────────
const UrgencyBadge = React.memo(function UrgencyBadge({
  urgency
}: {
  urgency: EmailSummary['urgency']
}) {
  if (!urgency) return null
  const styles = {
    urgent: 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30',
    normal: 'bg-muted/60 text-muted-foreground border-transparent',
    low: 'bg-green-500/15 text-green-600 dark:text-green-400 border-green-500/30'
  }
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-1.5 py-0.5 text-[10px] font-medium capitalize',
        styles[urgency]
      )}
    >
      {urgency}
    </span>
  )
})

// ─── Email Row ────────────────────────────────────────────────────────────────
const EmailRow = React.memo(function EmailRow({
  email,
  isSelected,
  onSelect,
  onStar
}: {
  email: EmailSummary
  isSelected: boolean
  onSelect: () => void
  onStar: (starred: boolean) => void
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'w-full text-left px-4 py-3 border-b border-border/40 hover:bg-muted/40 transition-colors group',
        isSelected && 'bg-muted/60',
        !email.isRead && 'bg-primary/5'
      )}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onStar(!email.isStarred)
          }}
          className="mt-0.5 shrink-0 text-muted-foreground hover:text-yellow-500 transition-colors"
        >
          <Star
            className={cn('h-3.5 w-3.5', email.isStarred && 'fill-yellow-500 text-yellow-500')}
          />
        </button>

        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center justify-between gap-2">
            <span
              className={cn(
                'truncate text-sm',
                !email.isRead ? 'font-semibold' : 'font-medium text-muted-foreground'
              )}
            >
              {email.fromName ?? email.fromEmail}
            </span>
            <span className="shrink-0 text-[11px] text-muted-foreground">
              {new Date(email.date).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric'
              })}
            </span>
          </div>

          <div
            className={cn(
              'truncate text-xs',
              !email.isRead ? 'font-medium text-foreground' : 'text-muted-foreground'
            )}
          >
            {email.subject}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="truncate text-[11px] text-muted-foreground flex-1">
              {email.snippet}
            </span>
            <UrgencyBadge urgency={email.urgency} />
          </div>
        </div>
      </div>
    </button>
  )
})

// ─── Compose Modal ────────────────────────────────────────────────────────────
function ComposeModal({
  onClose,
  defaultTo = '',
  defaultSubject = '',
  threadId,
  inReplyTo
}: {
  onClose: () => void
  defaultTo?: string
  defaultSubject?: string
  threadId?: string
  inReplyTo?: string
}) {
  const [to, setTo] = useState(defaultTo)
  const [subject, setSubject] = useState(defaultSubject)
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    setSending(true)
    setError('')
    try {
      await emailApi.send({ to, subject, body, threadId, inReplyTo })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-end p-6 pointer-events-none">
      <div className="pointer-events-auto w-full max-w-lg rounded-2xl border border-border/50 bg-background/95 backdrop-blur-xl shadow-2xl flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border/40">
          <h3 className="text-sm font-semibold">{threadId ? 'Reply' : 'New message'}</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={handleSend} className="flex flex-col gap-0">
          <input
            type="email"
            placeholder="To"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            required
            className="px-4 py-2 text-sm border-b border-border/40 bg-transparent focus:outline-none placeholder:text-muted-foreground"
          />
          <input
            type="text"
            placeholder="Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
            className="px-4 py-2 text-sm border-b border-border/40 bg-transparent focus:outline-none placeholder:text-muted-foreground"
          />
          <textarea
            placeholder="Write your message…"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            required
            rows={10}
            className="px-4 py-3 text-sm bg-transparent focus:outline-none resize-none placeholder:text-muted-foreground"
          />
          {error && <p className="px-4 pb-2 text-xs text-destructive">{error}</p>}
          <div className="px-4 py-3 border-t border-border/40 flex justify-end">
            <button
              type="submit"
              disabled={sending}
              className="rounded-lg bg-primary px-4 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
            >
              {sending ? 'Sending…' : 'Send'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Message Card ─────────────────────────────────────────────────────────────
const MessageCard = React.memo(function MessageCard({
  msg,
  defaultOpen
}: {
  msg: EmailMessage
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen ?? false)
  const isUnread = msg.labelIds.includes('UNREAD')

  return (
    <div className="px-6 py-4">
      <button type="button" onClick={() => setOpen((v) => !v)} className="w-full text-left">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-7 w-7 rounded-full bg-primary/20 flex items-center justify-center text-xs font-semibold shrink-0">
              {(msg.from?.[0] ?? '?').toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className={cn('text-sm truncate', isUnread && 'font-semibold')}>{msg.from}</p>
              {!open && <p className="text-xs text-muted-foreground truncate">{msg.snippet}</p>}
            </div>
          </div>
          <span className="shrink-0 text-[11px] text-muted-foreground ml-2">
            {msg.date
              ? new Date(msg.date).toLocaleString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })
              : ''}
          </span>
        </div>
      </button>

      {open && (
        <div className="mt-3">
          <div className="text-xs text-muted-foreground mb-3">
            <span className="font-medium">To:</span> {msg.to}
          </div>
          <iframe
            title="Email body"
            srcDoc={msg.body}
            sandbox="allow-same-origin"
            className="w-full min-h-[300px] border-0 bg-transparent"
            onLoad={(e) => {
              const iframe = e.currentTarget
              iframe.style.height = `${iframe.contentDocument?.body.scrollHeight ?? 300}px`
            }}
          />
        </div>
      )}
    </div>
  )
})

// ─── Thread Panel ─────────────────────────────────────────────────────────────
const ThreadPanel = React.memo(function ThreadPanel({
  threadId,
  onReply
}: {
  threadId: string
  userId: string
  onReply: (to: string, subject: string, inReplyTo: string) => void
}) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['email-thread', threadId],
    queryFn: () => emailApi.getThread(threadId),
    staleTime: 60_000
  })

  if (isLoading)
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
        Loading thread…
      </div>
    )

  if (error || !data)
    return (
      <div className="flex-1 flex items-center justify-center text-destructive text-sm">
        Failed to load thread
      </div>
    )

  const messages = data.messages ?? []
  const last = messages[messages.length - 1]

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Thread subject header */}
      <div className="px-6 py-4 border-b border-border/40 flex items-center justify-between">
        <h2 className="text-sm font-semibold truncate">{messages[0]?.subject ?? '(no subject)'}</h2>
        {last && (
          <button
            type="button"
            onClick={() =>
              onReply(last.from ?? '', `Re: ${last.subject ?? ''}`, last.messageId ?? '')
            }
            className="shrink-0 rounded-lg border border-border/60 px-3 py-1 text-xs font-medium hover:bg-muted/50 transition-colors ml-4"
          >
            Reply
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto divide-y divide-border/30">
        {messages.map((msg, i) => (
          <MessageCard key={msg.messageId ?? i} msg={msg} defaultOpen={i === messages.length - 1} />
        ))}
      </div>
    </div>
  )
})

// ─── Emails View ──────────────────────────────────────────────────────────────
export function EmailsView() {
  const qc = useQueryClient()
  const [urgencyFilter, setUrgencyFilter] = useState<string | undefined>()
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null)
  const [compose, setCompose] = useState<{
    to?: string
    subject?: string
    threadId?: string
    inReplyTo?: string
  } | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['emails', urgencyFilter],
    queryFn: () => emailApi.list({ urgency: urgencyFilter, pageSize: 50 }),
    staleTime: 30_000
  })

  const syncMutation = useMutation({
    mutationFn: emailApi.sync,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['emails'] })
  })

  const triageMutation = useMutation({
    mutationFn: () => emailApi.triage(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['emails'] })
  })

  const starMutation = useMutation({
    mutationFn: ({ messageId, starred }: { messageId: string; starred: boolean }) =>
      emailApi.toggleStar(messageId, starred),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['emails'] })
  })

  const handleSelect = useCallback(
    async (email: EmailSummary) => {
      setSelectedThreadId(email.threadId)
      if (!email.isRead) {
        await emailApi.markRead(email.messageId, true)
        qc.invalidateQueries({ queryKey: ['emails'] })
      }
    },
    [qc]
  )

  const emails = data?.items ?? []
  const unreadCount = emails.filter((e) => !e.isRead).length

  return (
    <div className="flex h-full flex-col">
      {/* ── Toolbar ── */}
      <div className="flex items-center gap-2 border-b border-border/40 px-4 py-2.5 shrink-0">
        <div className="flex items-center gap-1">
          <Mail className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-semibold">Inbox</span>
          {unreadCount > 0 && (
            <span className="ml-1 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
              {unreadCount}
            </span>
          )}
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          {(['urgent', 'normal', 'low'] as const).map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => setUrgencyFilter(urgencyFilter === u ? undefined : u)}
              className={cn(
                'rounded-full px-2.5 py-1 text-[11px] font-medium border capitalize transition-colors',
                urgencyFilter === u
                  ? u === 'urgent'
                    ? 'bg-red-500/20 border-red-500/40 text-red-600 dark:text-red-400'
                    : u === 'low'
                      ? 'bg-green-500/20 border-green-500/40 text-green-600 dark:text-green-400'
                      : 'bg-muted border-border text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
              )}
            >
              {u}
            </button>
          ))}

          <div className="w-px h-4 bg-border/60 mx-1" />

          <button
            type="button"
            onClick={() => triageMutation.mutate()}
            disabled={triageMutation.isPending}
            title="AI triage"
            className="flex items-center gap-1.5 rounded-lg border border-border/60 px-2.5 py-1.5 text-xs font-medium hover:bg-muted/50 disabled:opacity-50 transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {triageMutation.isPending ? 'Triaging…' : 'Triage'}
          </button>

          <button
            type="button"
            onClick={() => syncMutation.mutate()}
            disabled={syncMutation.isPending}
            title="Sync inbox"
            className="flex items-center gap-1.5 rounded-lg border border-border/60 px-2.5 py-1.5 text-xs font-medium hover:bg-muted/50 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', syncMutation.isPending && 'animate-spin')} />
            {syncMutation.isPending ? 'Syncing…' : 'Sync'}
          </button>

          <button
            type="button"
            onClick={() => setCompose({})}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-2.5 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <PenSquare className="h-3.5 w-3.5" />
            Compose
          </button>
        </div>
      </div>

      {/* ── Two-panel layout ── */}
      <div className="flex flex-1 overflow-hidden">
        {/* Email list */}
        <div className="w-80 shrink-0 border-r border-border/40 overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
              Loading…
            </div>
          ) : emails.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
              <MailOpen className="h-8 w-8 opacity-40" />
              <p className="text-sm">
                {urgencyFilter
                  ? 'No emails in this category'
                  : 'No emails — click Sync to fetch your inbox'}
              </p>
            </div>
          ) : (
            emails.map((email) => (
              <EmailRow
                key={email.messageId}
                email={email}
                isSelected={selectedThreadId === email.threadId}
                onSelect={() => handleSelect(email)}
                onStar={(starred) => starMutation.mutate({ messageId: email.messageId, starred })}
              />
            ))
          )}
        </div>

        {/* Detail panel */}
        <div className="flex-1 flex flex-col overflow-hidden bg-background/30">
          {selectedThreadId ? (
            <ThreadPanel
              threadId={selectedThreadId}
              userId=""
              onReply={(to, subject, inReplyTo) =>
                setCompose({ to, subject, threadId: selectedThreadId, inReplyTo })
              }
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 text-muted-foreground">
              <Mail className="h-10 w-10 opacity-20" />
              <p className="text-sm">Select an email to read it</p>
            </div>
          )}
        </div>
      </div>

      {/* Compose modal */}
      {compose !== null && (
        <ComposeModal
          onClose={() => setCompose(null)}
          defaultTo={compose.to}
          defaultSubject={compose.subject}
          threadId={compose.threadId}
          inReplyTo={compose.inReplyTo}
        />
      )}
    </div>
  )
}
