'use client'

import { Button } from '@repo/ui/components/button'
import { Input } from '@repo/ui/components/input'
import { Label } from '@repo/ui/components/label'
import { CheckCircle2, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { type FormEvent, Suspense, useEffect, useState } from 'react'
import { authClient } from '@/lib/auth-client'
import { AuthCard } from '../auth-card'

type VerifyState = 'verifying' | 'verified' | 'failed'

function ResendForm({ intro }: { intro: string }) {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleResend(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSent(false)
    try {
      const { error } = await authClient.sendVerificationEmail({ email, callbackURL: '/' })
      if (error) setError(error.message ?? 'Could not send the email. Please try again.')
      else setSent(true)
    } catch {
      setError('Could not reach the server. Check your connection and try again.')
    }
    setLoading(false)
  }

  return (
    <form onSubmit={handleResend} className="space-y-4">
      <p className="text-sm text-muted-foreground">{intro}</p>
      <div className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
          aria-invalid={error ? true : undefined}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {sent && (
        <p role="status" className="text-sm text-success">
          Sent. Check your inbox for a new link.
        </p>
      )}
      <Button type="submit" disabled={loading} className="w-full">
        {loading ? 'Sending…' : 'Send a new link'}
      </Button>
    </form>
  )
}

function TokenVerification({ token }: { token: string }) {
  const router = useRouter()
  const [state, setState] = useState<VerifyState>('verifying')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    authClient
      .verifyEmail({ query: { token } })
      .then(({ error }) => {
        if (cancelled) return
        if (error) {
          setError(error.message ?? 'This link is invalid or has expired.')
          setState('failed')
          return
        }
        setState('verified')
        timer = setTimeout(() => router.push('/auth/sign-in'), 2000)
      })
      .catch(() => {
        if (cancelled) return
        setError('Could not reach the server. Check your connection and try again.')
        setState('failed')
      })
    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
    }
  }, [token, router])

  if (state === 'verifying') {
    return (
      <p
        role="status"
        className="flex items-center justify-center gap-2 text-sm text-muted-foreground"
      >
        <Loader2 className="size-4 animate-spin" aria-hidden />
        Verifying your email…
      </p>
    )
  }

  if (state === 'verified') {
    return (
      <div role="status" className="space-y-4 text-center">
        <p className="flex items-center justify-center gap-2 text-sm text-success">
          <CheckCircle2 className="size-4" aria-hidden />
          Email verified. Taking you to sign in…
        </p>
        <Button asChild className="w-full">
          <Link href="/auth/sign-in">Continue to sign in</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <p role="alert" className="text-sm text-destructive">
        {error}
      </p>
      <ResendForm intro="Links expire after a while. Enter your email and we'll send a fresh one." />
    </div>
  )
}

function VerifyEmailContent() {
  const token = useSearchParams().get('token')
  if (token) return <TokenVerification token={token} />
  return <ResendForm intro="Didn't get the email? Enter your address and we'll send it again." />
}

export default function VerifyEmailPage() {
  return (
    <AuthCard title="Verify your email" description="Open the link we sent to your inbox.">
      <Suspense
        fallback={
          <p role="status" className="text-center text-sm text-muted-foreground">
            Loading…
          </p>
        }
      >
        <VerifyEmailContent />
      </Suspense>
      <p className="text-center text-sm text-muted-foreground">
        <Link href="/auth/sign-in" className="font-medium text-primary hover:underline">
          Back to sign in
        </Link>
      </p>
    </AuthCard>
  )
}
