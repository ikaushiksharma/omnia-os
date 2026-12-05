'use client'

import type { InvitationResponse } from '@repo/api-client'
import { ApiError, invitationsApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Popover, PopoverContent, PopoverTrigger } from '@repo/ui/components/popover'
import { EmptyState, ErrorState, LoadingRows } from '@repo/ui/components/state'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, BellOff, Check, X } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

const PENDING_KEY = ['invitations', 'pending'] as const

export function InvitationsInbox() {
  const queryClient = useQueryClient()
  // Rows being accepted or declined, so only that row is disabled.
  const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(new Set())

  const markBusy = (id: string, busy: boolean) =>
    setBusyIds((prev) => {
      const next = new Set(prev)
      if (busy) next.add(id)
      else next.delete(id)
      return next
    })

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: PENDING_KEY,
    queryFn: invitationsApi.getPending,
    staleTime: 30_000,
    refetchInterval: 60_000
  })

  const invitations = Array.isArray(data) ? data : []
  const hasInvalidData = data !== undefined && !Array.isArray(data)

  const removeFromList = (id: string) =>
    queryClient.setQueryData<InvitationResponse[]>(PENDING_KEY, (prev = []) =>
      Array.isArray(prev) ? prev.filter((inv) => inv.id !== id) : []
    )

  const acceptMutation = useMutation({
    mutationFn: (id: string) => invitationsApi.accept(id),
    onMutate: (id) => markBusy(id, true),
    onSuccess: (_, id) => {
      removeFromList(id)
      queryClient.invalidateQueries({ queryKey: ['watchlist', 'shared'] })
      toast.success('Invitation accepted')
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Could not accept the invitation')
    },
    onSettled: (_data, _err, id) => markBusy(id, false)
  })

  const rejectMutation = useMutation({
    mutationFn: (id: string) => invitationsApi.reject(id),
    onMutate: (id) => markBusy(id, true),
    onSuccess: (_, id) => {
      removeFromList(id)
      toast.success('Invitation declined')
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Could not decline the invitation')
    },
    onSettled: (_data, _err, id) => markBusy(id, false)
  })

  const pendingCount = invitations.length

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className="relative text-muted-foreground"
          aria-label={
            pendingCount > 0
              ? `Notifications, ${pendingCount} pending invite${pendingCount === 1 ? '' : 's'}`
              : 'Notifications'
          }
        >
          <Bell aria-hidden />
          {pendingCount > 0 && (
            <span
              aria-hidden
              className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-xs leading-none font-medium text-primary-foreground tabular-nums"
            >
              {pendingCount > 9 ? '9+' : pendingCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent align="end" className="w-[min(20rem,calc(100vw-2rem))] p-0">
        <div className="flex items-center justify-between border-b px-3 py-2.5">
          <h2 className="text-sm font-semibold">Notifications</h2>
          {pendingCount > 0 && (
            <span className="text-xs text-muted-foreground tabular-nums">
              {pendingCount} pending
            </span>
          )}
        </div>

        <section aria-labelledby="watchlist-invites-heading">
          <h3
            id="watchlist-invites-heading"
            className="px-3 pt-2.5 pb-1 text-xs font-medium text-muted-foreground"
          >
            Watchlist invites
          </h3>

          {isLoading ? (
            <LoadingRows rows={2} className="px-3 pb-3" rowClassName="h-16" />
          ) : (isError || hasInvalidData) && pendingCount === 0 ? (
            <ErrorState
              compact
              title="Couldn't load notifications"
              onRetry={() => void refetch()}
            />
          ) : pendingCount === 0 ? (
            <EmptyState
              compact
              icon={BellOff}
              title="You're all caught up"
              description="Invites to shared watchlists show up here."
            />
          ) : (
            <ul className="max-h-80 divide-y overflow-y-auto">
              {invitations.map((inv) => {
                const busy = busyIds.has(inv.id)
                return (
                  <li key={inv.id} className="flex flex-col gap-1 px-3 py-3">
                    <p className="text-sm leading-snug">
                      <span className="font-medium">{inv.sender.name}</span>
                      {' invited you to '}
                      <span className="font-medium">&ldquo;{inv.watchlist.name}&rdquo;</span>
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{inv.sender.email}</p>
                    <div className="mt-1.5 flex gap-2">
                      <Button
                        size="sm"
                        className="flex-1"
                        disabled={busy}
                        onClick={() => acceptMutation.mutate(inv.id)}
                      >
                        <Check aria-hidden />
                        Accept
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        disabled={busy}
                        onClick={() => rejectMutation.mutate(inv.id)}
                      >
                        <X aria-hidden />
                        Decline
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </PopoverContent>
    </Popover>
  )
}
