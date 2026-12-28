'use client'

import { type EmailListResponse, type EmailSummary, emailApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { IconSwap } from '@repo/ui/components/icon-swap'
import { PageHeader, pageGutter } from '@repo/ui/components/page-header'
import { EmptyState, ErrorState, LoadingRows } from '@repo/ui/components/state'
import { cn } from '@repo/ui/lib/utils'
import { type QueryKey, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Inbox, Mail, PenSquare, RefreshCw, Sparkles, Star } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import React, { useCallback, useState } from 'react'
import { toast } from 'sonner'
import { type ComposeDraft, EmailComposeDialog } from './email-compose-dialog'
import { ThreadPanel } from './email-thread'

type Urgency = NonNullable<EmailSummary['urgency']>

const URGENCY_TEXT: Record<Urgency, string> = {
  urgent: 'text-destructive',
  normal: 'text-muted-foreground',
  low: 'text-success'
}

const UrgencyBadge = React.memo(function UrgencyBadge({
  urgency
}: {
  urgency: EmailSummary['urgency']
}) {
  if (!urgency || urgency === 'normal') return null
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-md border bg-background px-1.5 py-0.5 text-xs font-medium capitalize',
        URGENCY_TEXT[urgency]
      )}
    >
      {urgency}
    </span>
  )
})

const EmailRow = React.memo(function EmailRow({
  email,
  isSelected,
  onSelect,
  onStar
}: {
  email: EmailSummary
  isSelected: boolean
  onSelect: (email: EmailSummary) => void
  onStar: (email: EmailSummary) => void
}) {
  const sender = email.fromName ?? email.fromEmail
  return (
    <li
      className={cn(
        'relative flex items-start gap-1 border-b px-2 py-2 transition-colors hover:bg-muted',
        isSelected && 'bg-muted'
      )}
    >
      {!email.isRead && (
        <span aria-hidden className="absolute top-5 left-1 size-1.5 rounded-full bg-primary" />
      )}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={email.isStarred ? `Unstar email from ${sender}` : `Star email from ${sender}`}
        aria-pressed={email.isStarred}
        onClick={() => onStar(email)}
        className="mt-0.5 ml-1 text-muted-foreground hover:text-warning"
      >
        <IconSwap
          active={email.isStarred}
          activeIcon={<Star className="size-4 fill-warning text-warning" />}
          inactiveIcon={<Star className="size-4" />}
        />
      </Button>

      <button
        type="button"
        onClick={() => onSelect(email)}
        aria-current={isSelected ? 'true' : undefined}
        className="min-w-0 flex-1 space-y-0.5 rounded-md px-2 py-1 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <span className="flex items-center justify-between gap-2">
          <span
            className={cn(
              'truncate text-sm',
              email.isRead ? 'font-medium text-muted-foreground' : 'font-semibold text-foreground'
            )}
          >
            {sender}
            {!email.isRead && <span className="sr-only"> (unread)</span>}
          </span>
          <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
            {new Date(email.date).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric'
            })}
          </span>
        </span>
        <span
          className={cn(
            'block truncate text-sm',
            email.isRead ? 'text-muted-foreground' : 'font-medium text-foreground'
          )}
        >
          {email.subject || '(no subject)'}
        </span>
        <span className="flex items-center gap-2">
          <span className="flex-1 truncate text-xs text-muted-foreground">{email.snippet}</span>
          <UrgencyBadge urgency={email.urgency} />
        </span>
      </button>
    </li>
  )
})

function errorMessage(err: unknown, fallback: string) {
  return err instanceof Error && err.message ? err.message : fallback
}

export function EmailsView() {
  const qc = useQueryClient()
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const selectedThreadId = params.get('thread')
  const [urgencyFilter, setUrgencyFilter] = useState<Urgency | undefined>()
  const [compose, setCompose] = useState<ComposeDraft | null>(null)

  const setThread = useCallback(
    (threadId: string | null) => {
      const next = new URLSearchParams(params.toString())
      if (threadId) next.set('thread', threadId)
      else next.delete('thread')
      const qs = next.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    },
    [params, pathname, router]
  )

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['emails', urgencyFilter],
    queryFn: () => emailApi.list({ urgency: urgencyFilter, pageSize: 50 }),
    staleTime: 30_000
  })

  const syncMutation = useMutation({
    mutationFn: emailApi.sync,
    onSuccess: (res) => {
      toast.success(
        res?.synced
          ? `Synced ${res.synced} email${res.synced === 1 ? '' : 's'}`
          : 'Inbox is up to date'
      )
      return qc.invalidateQueries({ queryKey: ['emails'] })
    },
    onError: (err) => toast.error(errorMessage(err, "Couldn't sync your inbox"))
  })

  const triageMutation = useMutation({
    mutationFn: () => emailApi.triage(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['emails'] }),
    onError: (err) => toast.error(errorMessage(err, "Couldn't triage your inbox"))
  })

  const starMutation = useMutation({
    mutationFn: ({ messageId, starred }: { messageId: string; starred: boolean }) =>
      emailApi.toggleStar(messageId, starred),
    onMutate: async ({ messageId, starred }) => {
      await qc.cancelQueries({ queryKey: ['emails'] })
      const snapshot = qc.getQueriesData<EmailListResponse>({ queryKey: ['emails'] })
      qc.setQueriesData<EmailListResponse>({ queryKey: ['emails'] }, (old) =>
        old
          ? {
              ...old,
              items: old.items.map((e) =>
                e.messageId === messageId ? { ...e, isStarred: starred } : e
              )
            }
          : old
      )
      return { snapshot }
    },
    onError: (err, _vars, ctx) => {
      for (const [key, value] of ctx?.snapshot ?? ([] as [QueryKey, unknown][])) {
        qc.setQueryData(key, value)
      }
      toast.error(errorMessage(err, "Couldn't update the star"))
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['emails'] })
  })

  const handleStar = useCallback(
    (email: EmailSummary) =>
      starMutation.mutate({ messageId: email.messageId, starred: !email.isStarred }),
    [starMutation.mutate]
  )

  const handleSelect = useCallback(
    async (email: EmailSummary) => {
      setThread(email.threadId)
      if (email.isRead) return
      try {
        await emailApi.markRead(email.messageId, true)
        qc.invalidateQueries({ queryKey: ['emails'] })
      } catch {
        // Reading still works; the unread marker just stays until the next sync.
      }
    },
    [qc, setThread]
  )

  const emails = data?.items ?? []
  const unreadCount = emails.filter((e) => !e.isRead).length
  const hasThread = Boolean(selectedThreadId)

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader
        title="Email"
        description={
          unreadCount > 0 ? `${unreadCount} unread in your inbox` : 'Your inbox, triaged.'
        }
        className={cn(hasThread && 'max-lg:hidden')}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => triageMutation.mutate()}
              disabled={triageMutation.isPending}
            >
              <Sparkles />
              {triageMutation.isPending ? 'Triaging...' : 'Triage'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => syncMutation.mutate()}
              disabled={syncMutation.isPending}
            >
              <RefreshCw
                className={cn(syncMutation.isPending && 'animate-spin motion-reduce:animate-none')}
              />
              {syncMutation.isPending ? 'Syncing...' : 'Sync'}
            </Button>
            <Button size="sm" onClick={() => setCompose({})}>
              <PenSquare />
              Compose
            </Button>
          </>
        }
      />

      <div
        className={cn(pageGutter, 'flex min-h-0 flex-1 pb-4 sm:pb-6', hasThread && 'max-lg:pt-4')}
      >
        <div className="flex min-h-[28rem] w-full overflow-hidden rounded-2xl border bg-card shadow-card">
          <section
            aria-label="Inbox"
            className={cn(
              'flex w-full shrink-0 flex-col lg:w-80 lg:border-r xl:w-96',
              hasThread && 'max-lg:hidden'
            )}
          >
            <fieldset
              aria-label="Filter by urgency"
              className="flex min-w-0 shrink-0 items-center gap-1 border-b px-3 py-2"
            >
              {(['urgent', 'normal', 'low'] as const).map((u) => {
                const active = urgencyFilter === u
                return (
                  <Button
                    key={u}
                    variant={active ? 'secondary' : 'ghost'}
                    size="sm"
                    aria-pressed={active}
                    onClick={() => setUrgencyFilter(active ? undefined : u)}
                    className={cn('h-8 capitalize', active && URGENCY_TEXT[u])}
                  >
                    {u}
                  </Button>
                )
              })}
            </fieldset>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {isLoading ? (
                <LoadingRows rows={8} className="p-3" rowClassName="h-16" label="Loading emails" />
              ) : isError ? (
                <ErrorState title="Couldn't load your inbox" onRetry={() => refetch()} compact />
              ) : emails.length === 0 ? (
                urgencyFilter ? (
                  <EmptyState
                    compact
                    icon={Inbox}
                    title={`No ${urgencyFilter} emails`}
                    action={
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setUrgencyFilter(undefined)}
                      >
                        Clear filter
                      </Button>
                    }
                  />
                ) : (
                  <EmptyState
                    compact
                    icon={Inbox}
                    title="No emails yet"
                    description="Sync to fetch your latest messages."
                    action={
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => syncMutation.mutate()}
                        disabled={syncMutation.isPending}
                      >
                        <RefreshCw />
                        Sync inbox
                      </Button>
                    }
                  />
                )
              ) : (
                <ul>
                  {emails.map((email) => (
                    <EmailRow
                      key={email.messageId}
                      email={email}
                      isSelected={selectedThreadId === email.threadId}
                      onSelect={handleSelect}
                      onStar={handleStar}
                    />
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section
            aria-label="Reader"
            className={cn('flex min-w-0 flex-1 flex-col', !hasThread && 'max-lg:hidden')}
          >
            {selectedThreadId ? (
              <ThreadPanel
                key={selectedThreadId}
                threadId={selectedThreadId}
                onBack={() => setThread(null)}
                onReply={(to, subject, inReplyTo) =>
                  setCompose({ to, subject, threadId: selectedThreadId, inReplyTo })
                }
              />
            ) : (
              <EmptyState
                className="flex-1"
                icon={Mail}
                title="No email selected"
                description="Pick a message from the list to read it here."
              />
            )}
          </section>
        </div>
      </div>

      <EmailComposeDialog draft={compose} onClose={() => setCompose(null)} />
    </div>
  )
}
