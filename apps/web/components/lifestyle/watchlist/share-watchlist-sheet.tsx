'use client'

import { ApiError, watchlistApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Input } from '@repo/ui/components/input'
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@repo/ui/components/sheet'
import { useMutation } from '@tanstack/react-query'
import type React from 'react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  watchlistId: string
  watchlistName: string
}

/**
 * Controlled so the caller decides which list is being shared — the trigger and
 * the sheet no longer have to agree on it separately.
 */
export function ShareWatchlistSheet({ open, onOpenChange, watchlistId, watchlistName }: Props) {
  const [email, setEmail] = useState('')

  useEffect(() => {
    if (open) setEmail('')
  }, [open])

  const shareMutation = useMutation({
    mutationFn: (value: string) => watchlistApi.shareWatchlist(watchlistId, value),
    onSuccess: () => {
      toast.success(`Invitation sent for "${watchlistName}"`)
      onOpenChange(false)
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Failed to send invitation')
    }
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = email.trim()
    if (!trimmed) return
    shareMutation.mutate(trimmed)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Share &ldquo;{watchlistName}&rdquo;</SheetTitle>
          <p className="text-sm text-muted-foreground">
            Enter the email address of the person you&apos;d like to invite. They will receive a
            notification and can accept or decline.
          </p>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3 px-4">
          <Input
            type="email"
            placeholder="user@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={shareMutation.isPending}
          />
          <SheetFooter>
            <Button
              type="submit"
              disabled={!email.trim() || shareMutation.isPending}
              className="w-full"
            >
              {shareMutation.isPending ? 'Sending…' : 'Send invitation'}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}
