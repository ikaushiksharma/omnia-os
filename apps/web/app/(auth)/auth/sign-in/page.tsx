'use client'

import { Button } from '@repo/ui/components/button'
import { Input } from '@repo/ui/components/input'
import { Label } from '@repo/ui/components/label'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { type FormEvent, Suspense, useState } from 'react'
import { PasswordInput } from '@/components/auth/password-input'
import { signIn } from '@/lib/auth-client'
import { AuthCard, AuthDivider, safeCallbackPath } from '../auth-card'
import { SocialButtons, type SocialProvider } from '../social-buttons'

function SignInForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const callbackPath = safeCallbackPath(searchParams.get('callbackURL'))
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [socialPending, setSocialPending] = useState<SocialProvider | null>(null)

  // Better Auth wants an absolute URL; build it from our own origin only.
  const absoluteCallback = () => `${window.location.origin}${callbackPath}`

  async function handleUsernameSignIn(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const { error } = await signIn.username({
        username,
        password,
        callbackURL: absoluteCallback()
      })
      if (error) {
        setError(
          error.message === 'Invalid username or password'
            ? 'Incorrect username or password. If you joined with Google or GitHub, use that button below, or set a password in Settings > Security first.'
            : (error.message ?? 'Sign in failed. Please try again.')
        )
        setLoading(false)
        return
      }
      router.push(callbackPath)
    } catch {
      setError('Could not reach the server. Check your connection and try again.')
      setLoading(false)
    }
  }

  async function handleSocial(provider: SocialProvider) {
    setSocialPending(provider)
    setError('')
    try {
      const { error } = await signIn.social({ provider, callbackURL: absoluteCallback() })
      if (error) {
        setError(error.message ?? 'Could not start sign in. Please try again.')
        setSocialPending(null)
      }
      // On success the browser is already leaving for the provider.
    } catch {
      setError('Could not reach the server. Check your connection and try again.')
      setSocialPending(null)
    }
  }

  const busy = loading || socialPending !== null

  return (
    <AuthCard title="Welcome back" description="Sign in to your workspace">
      <form onSubmit={handleUsernameSignIn} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="username">Username</Label>
          <Input
            id="username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={error ? true : undefined}
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <Label htmlFor="password">Password</Label>
            <Link
              href="/auth/forgot-password"
              className="rounded-sm text-xs text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            aria-invalid={error ? true : undefined}
          />
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" disabled={busy} className="w-full">
          {loading ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      <AuthDivider label="or continue with" />

      <SocialButtons pending={socialPending} disabled={loading} onSelect={handleSocial} />

      <p className="text-center text-sm text-muted-foreground">
        New to Omnia?{' '}
        <Link href="/auth/sign-up" className="font-medium text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </AuthCard>
  )
}

export default function SignInPage() {
  return (
    <Suspense fallback={null}>
      <SignInForm />
    </Suspense>
  )
}
