'use client'

import { type EmailMessage, emailApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { ErrorState, LoadingRows } from '@repo/ui/components/state'
import { cn } from '@repo/ui/lib/utils'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, ChevronDown, Reply } from 'lucide-react'
import React, { useId, useState } from 'react'

const MessageCard = React.memo(function MessageCard({
  msg,
  defaultOpen
}: {
  msg: EmailMessage
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen ?? false)
  const bodyId = useId()
  const isUnread = msg.labelIds.includes('UNREAD')

  return (
    <div className="px-4 py-4 sm:px-6">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={bodyId}
        className="-mx-2 flex w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left outline-none transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div
            aria-hidden
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-foreground"
          >
            {(msg.from?.[0] ?? '?').toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className={cn('truncate text-sm', isUnread ? 'font-semibold' : 'font-medium')}>
              {msg.from}
            </p>
            {!open && msg.snippet && (
              <p className="truncate text-xs text-muted-foreground">{msg.snippet}</p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="text-xs tabular-nums text-muted-foreground">
            {msg.date
              ? new Date(msg.date).toLocaleString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })
              : ''}
          </span>
          <ChevronDown
            aria-hidden
            className={cn(
              'size-4 text-muted-foreground transition-transform motion-reduce:transition-none',
              open && 'rotate-180'
            )}
          />
        </div>
      </button>

      {open && (
        <div id={bodyId} className="mt-3">
          <p className="mb-3 text-xs text-muted-foreground">
            <span className="font-medium">To:</span> {msg.to}
          </p>
          {/* Emails are authored for a white page, so the frame stays white in dark mode too. */}
          <iframe
            title={`Message from ${msg.from}`}
            srcDoc={msg.body}
            sandbox="allow-same-origin"
            className="min-h-[300px] w-full rounded-lg border bg-white"
            onLoad={(e) => {
              const iframe = e.currentTarget
              iframe.style.height = `${(iframe.contentDocument?.body.scrollHeight ?? 284) + 16}px`
            }}
          />
        </div>
      )}
    </div>
  )
})

export const ThreadPanel = React.memo(function ThreadPanel({
  threadId,
  onReply,
  onBack
}: {
  threadId: string
  onReply: (to: string, subject: string, inReplyTo: string) => void
  onBack: () => void
}) {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['email-thread', threadId],
    queryFn: () => emailApi.getThread(threadId),
    staleTime: 60_000
  })

  const messages = data?.messages ?? []
  const last = messages[messages.length - 1]
  const subject = messages[0]?.subject || '(no subject)'

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-2 border-b px-2 py-2 sm:px-4">
        <Button variant="ghost" size="sm" onClick={onBack} className="md:hidden">
          <ArrowLeft />
          Back
        </Button>
        <h2 className="min-w-0 flex-1 truncate hidden text-sm font-semibold md:block md:px-2">
          {isLoading ? 'Loading thread' : subject}
        </h2>
        {last && (
          <Button
            variant="outline"
            size="sm"
            className="ml-auto"
            onClick={() =>
              onReply(last.from ?? '', `Re: ${last.subject ?? ''}`, last.messageId ?? '')
            }
          >
            <Reply />
            Reply
          </Button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {isLoading ? (
          <LoadingRows rows={3} className="p-4 sm:p-6" rowClassName="h-16" label="Loading thread" />
        ) : isError || !data ? (
          <ErrorState title="Couldn't load this thread" onRetry={() => refetch()} />
        ) : (
          <>
            <h2 className="px-4 pt-4 text-base font-semibold md:hidden">{subject}</h2>
            <div className="divide-y">
              {messages.map((msg, i) => (
                <MessageCard
                  key={msg.messageId ?? i}
                  msg={msg}
                  defaultOpen={i === messages.length - 1}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
})
