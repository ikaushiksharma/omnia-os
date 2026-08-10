'use client'

import type { DashboardData } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Skeleton } from '@repo/ui/components/skeleton'
import { ArrowRight, Inbox, Mail, Popcorn } from 'lucide-react'
import Link from 'next/link'
import { CardHead, DashCard, STATUS_COLOR } from './shared'

const WATCH_SEGMENTS = [
  { key: 'wantToWatch', label: 'To watch', color: 'var(--viz-1)' },
  { key: 'watched', label: 'Watched', color: 'var(--viz-3)' }
] as const

export function LibraryCard({ data, loading }: { data?: DashboardData; loading: boolean }) {
  const watchlist = data?.watchlist
  const emails = data?.emails
  const total = watchlist?.total ?? 0

  return (
    <DashCard className="min-h-[280px]">
      <CardHead
        title="Inbox & library"
        description={
          emails ? `${emails.unread} unread email${emails.unread === 1 ? '' : 's'}` : 'Loading…'
        }
        icon={Inbox}
        action={
          <Button variant="ghost" size="sm" asChild className="h-7 px-2 text-xs">
            <Link href="/communications/emails">
              Mail <ArrowRight className="size-3" />
            </Link>
          </Button>
        }
      />

      {loading ? (
        <div className="space-y-3 px-5 pb-5">
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-8 w-full rounded-xl" />
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-4 px-5 pb-5">
          {/* Unread mail */}
          {emails && emails.recent.length > 0 ? (
            <ul className="space-y-1.5">
              {emails.recent.slice(0, 3).map((email) => (
                <li key={email.id}>
                  <Link
                    href="/communications/emails"
                    className="flex items-start gap-2 rounded-lg px-1 py-1 transition-colors hover:bg-accent/50"
                  >
                    <Mail
                      className="mt-0.5 size-3.5 shrink-0"
                      style={{
                        color:
                          email.urgency === 'urgent' ? STATUS_COLOR.critical : 'var(--viz-muted)'
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs">{email.subject}</p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {email.from}
                        {email.urgency === 'urgent' ? ' · urgent' : ''}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground text-xs">Inbox is clear.</p>
          )}

          {/* Watchlist part-to-whole */}
          <div className="mt-auto border-glass-border border-t pt-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-muted-foreground text-xs">
                <Popcorn className="size-3.5" /> Watchlist
              </span>
              <Link
                href="/lifestyle/watchlist"
                className="text-[11px] text-muted-foreground transition-colors hover:text-primary"
              >
                {total} title{total === 1 ? '' : 's'}
              </Link>
            </div>

            {total === 0 ? (
              <p className="text-[11px] text-muted-foreground">Nothing saved yet.</p>
            ) : (
              <>
                <div className="flex h-2.5 w-full gap-[2px] overflow-hidden rounded-full">
                  {WATCH_SEGMENTS.map((segment) => {
                    const value = watchlist?.[segment.key] ?? 0
                    if (value === 0) return null
                    return (
                      <span
                        key={segment.key}
                        className="h-full first:rounded-l-full last:rounded-r-full"
                        style={{
                          width: `${(value / total) * 100}%`,
                          backgroundColor: segment.color
                        }}
                        title={`${segment.label}: ${value}`}
                      />
                    )
                  })}
                </div>
                <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                  {WATCH_SEGMENTS.map((segment) => (
                    <li
                      key={segment.key}
                      className="flex items-center gap-1.5 text-[11px] text-muted-foreground"
                    >
                      <span
                        className="size-2 rounded-[2px]"
                        style={{ backgroundColor: segment.color }}
                        aria-hidden
                      />
                      {segment.label}
                      <span className="font-medium text-foreground tabular-nums">
                        {watchlist?.[segment.key] ?? 0}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      )}
    </DashCard>
  )
}
