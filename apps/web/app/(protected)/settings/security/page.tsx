'use client'

import { Button } from '@repo/ui/components/button'
import { Label } from '@repo/ui/components/label'
import { Skeleton } from '@repo/ui/components/skeleton'
import { ErrorState } from '@repo/ui/components/state'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { type FormEvent, useState } from 'react'
import { toast } from 'sonner'
import { PasswordInput } from '@/components/auth/password-input'
import { useSession } from '@/lib/auth-client'
import { SettingsSection } from '../settings-section'

const HAS_PASSWORD_KEY = ['user', 'has-password'] as const

async function fetchHasPassword(): Promise<boolean> {
  const res = await fetch('/api/user/has-password', { credentials: 'include' })
  // A failed check must not be read as "no password", or we'd offer the wrong form.
  if (!res.ok) throw new Error(`has-password failed: ${res.status}`)
  const data = (await res.json()) as { data?: { hasPassword: boolean } }
  return data?.data?.hasPassword ?? false
}

async function submitSetPassword(payload: {
  newPassword: string
  currentPassword?: string
}): Promise<{ ok: boolean; message: string }> {
  try {
    const res = await fetch('/api/user/password', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload)
    })
    const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string }
    if (!res.ok) {
      return { ok: false, message: data.message ?? data.error ?? 'Could not update your password.' }
    }
    return { ok: true, message: data.message ?? 'Password updated' }
  } catch {
    return {
      ok: false,
      message: 'Could not reach the server. Check your connection and try again.'
    }
  }
}

export default function SecurityPage() {
  const queryClient = useQueryClient()
  const { isPending } = useSession()
  const {
    data: hasPassword,
    isLoading,
    isError,
    refetch
  } = useQuery({
    queryKey: HAS_PASSWORD_KEY,
    queryFn: fetchHasPassword,
    enabled: !isPending
  })

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setSaving(true)
    const result = await submitSetPassword({
      newPassword,
      currentPassword: hasPassword ? currentPassword : undefined
    })
    setSaving(false)

    if (!result.ok) {
      setError(result.message)
      return
    }
    toast.success(result.message)
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    queryClient.setQueryData(HAS_PASSWORD_KEY, true)
  }

  if (isPending || isLoading) {
    return (
      <div role="status" aria-label="Loading security settings">
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    )
  }

  if (isError || hasPassword === undefined) {
    return (
      <div className="rounded-xl border bg-card">
        <ErrorState title="Couldn't load your sign-in settings" onRetry={() => void refetch()} />
      </div>
    )
  }

  return (
    <SettingsSection
      title={hasPassword ? 'Change password' : 'Set a password'}
      description={
        hasPassword
          ? 'You will need your current password.'
          : 'Add a password so you can sign in with your username as well as a social account.'
      }
    >
      <form onSubmit={handleSubmit} className="max-w-sm space-y-4" noValidate>
        {hasPassword && (
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <Label htmlFor="current-password">Current password</Label>
              <Link
                href="/auth/forgot-password"
                className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                Forgot it?
              </Link>
            </div>
            <PasswordInput
              id="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              autoComplete="current-password"
              readOnly={saving}
            />
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="new-password">New password</Label>
          <PasswordInput
            id="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            minLength={8}
            aria-describedby="new-password-hint"
            autoComplete="new-password"
            readOnly={saving}
          />
          <p id="new-password-hint" className="text-xs text-muted-foreground">
            At least 8 characters.
          </p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="confirm-password">Confirm new password</Label>
          <PasswordInput
            id="confirm-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            autoComplete="new-password"
            readOnly={saving}
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <Button type="submit" disabled={saving}>
          {saving ? 'Saving…' : hasPassword ? 'Update password' : 'Set password'}
        </Button>
      </form>
    </SettingsSection>
  )
}
