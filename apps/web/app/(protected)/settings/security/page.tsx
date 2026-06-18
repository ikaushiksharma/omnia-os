'use client'

import { Button } from '@repo/ui/components/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@repo/ui/components/card'
import { Input } from '@repo/ui/components/input'
import { Label } from '@repo/ui/components/label'
import { useEffect, useState } from 'react'
import { useSession } from '@/lib/auth-client'

async function fetchHasPassword(): Promise<boolean> {
  const res = await fetch('/api/user/has-password', { credentials: 'include' })
  if (!res.ok) return false
  const data = (await res.json()) as { data?: { hasPassword: boolean } }
  return data?.data?.hasPassword ?? false
}

async function submitSetPassword(payload: {
  newPassword: string
  currentPassword?: string
}): Promise<{ ok: boolean; message: string }> {
  const res = await fetch('/api/user/password', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload)
  })
  const data = (await res.json()) as { message?: string; error?: string }
  if (!res.ok) {
    return { ok: false, message: data.message ?? data.error ?? 'Failed to update password.' }
  }
  return { ok: true, message: data.message ?? 'Password updated successfully.' }
}

export default function SecurityPage() {
  const { isPending } = useSession()
  const [hasPassword, setHasPassword] = useState<boolean | null>(null)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    if (!isPending) {
      fetchHasPassword().then(setHasPassword)
    }
  }, [isPending])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)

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

    if (result.ok) {
      setSuccess(result.message)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      // Now user has a password
      setHasPassword(true)
    } else {
      setError(result.message)
    }
  }

  if (isPending || hasPassword === null) {
    return (
      <div className="mx-auto max-w-7xl px-2 py-6 sm:px-4 md:px-8">
        <div className="h-8 w-40 rounded bg-muted animate-pulse" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-2 py-6 space-y-4 sm:px-4 md:px-8">
      <div>
        <h3 className="text-lg font-medium">Security</h3>
        <p className="text-sm text-muted-foreground">Manage your password for username login.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{hasPassword ? 'Change Password' : 'Set a Password'}</CardTitle>
          <CardDescription>
            {hasPassword
              ? 'Update your password. You will need your current password.'
              : 'Set a password so you can sign in with your username and password in addition to social login.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4 max-w-sm">
            {hasPassword && (
              <div className="space-y-1.5">
                <Label htmlFor="current-password">Current Password</Label>
                <Input
                  id="current-password"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  disabled={saving}
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="new-password">New Password</Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={8}
                placeholder="Min. 8 characters"
                autoComplete="new-password"
                disabled={saving}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm-password">Confirm New Password</Label>
              <Input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                placeholder="Re-enter new password"
                autoComplete="new-password"
                disabled={saving}
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}
            {success && <p className="text-sm text-green-600 dark:text-green-400">{success}</p>}

            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : hasPassword ? 'Update Password' : 'Set Password'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {!hasPassword && (
        <p className="text-sm text-muted-foreground">
          You can also reset your password via email using{' '}
          <a href="/auth/forgot-password" className="text-primary hover:underline">
            Forgot Password
          </a>
          .
        </p>
      )}
    </div>
  )
}
