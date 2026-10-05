'use client'

import { ApiError, watchlistApi } from '@repo/api-client'
import { Button } from '@repo/ui/components/button'
import { Input } from '@repo/ui/components/input'
import { Label } from '@repo/ui/components/label'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@repo/ui/components/sheet'
import { useMutation } from '@tanstack/react-query'
import type React from 'react'
import { useEffect, useId, useState } from 'react'
import { toast } from 'sonner'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  watchlistId: string
  watchlistName: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Controlled so the caller decides which list is being shared. The trigger and
 * the sheet no longer have to agree on it separately.
 */
export function ShareWatchlistSheet({ open, onOpenChange, watchlistId, watchlistName }: Props) {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const inputId = useId()
  const errorId = `${inputId}-error`

  useEffect(() => {
    if (open) {
      setEmail('')
      setError(null)
    }
  }, [open])

  const shareMutation = useMutation({
    mutationFn: (value: string) => watchlistApi.shareWatchlist(watchlistId, value),
    onSuccess: () => {
      toast.success(`Invitation sent for "${watchlistName}"`)
      onOpenChange(false)
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : 'Could not send the invitation. Try again.')
    }
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = email.trim()
    if (!trimmed) return
    if (!EMAIL_RE.test(trimmed)) {
      setError('Enter a valid email address.')
      return
    }
    setError(null)
    shareMutation.mutate(trimmed)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Share &ldquo;{watchlistName}&rdquo;</SheetTitle>
          <SheetDescription>
            Invite someone by email. They get a notification and can accept or decline.
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3 px-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor={inputId}>Email address</Label>
            <Input
              id={inputId}
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                if (error) setError(null)
              }}
              disabled={shareMutation.isPending}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
            />
            {error && (
              <p id={errorId} className="text-xs text-destructive">
                {error}
              </p>
            )}
          </div>
          <SheetFooter className="px-0">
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
