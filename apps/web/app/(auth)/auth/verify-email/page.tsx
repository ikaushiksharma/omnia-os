'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { authClient } from '@/lib/auth-client'

function VerifyEmailContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)
  const [email, setEmail] = useState('')

  useEffect(() => {
    const token = searchParams.get('token')
    if (token) {
      setLoading(true)
      authClient
        .verifyEmail({ query: { token } })
        .then(({ error }) => {
          if (error) setError(error.message ?? 'Verification failed')
          else {
            setInfo('Email verified! You can now sign in.')
            setTimeout(() => router.push('/auth/sign-in'), 2000)
          }
        })
        .finally(() => setLoading(false))
    }
  }, [searchParams, router])

  async function handleResend(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setInfo('')
    const { error } = await authClient.sendVerificationEmail({ email, callbackURL: '/' })
    if (error) setError(error.message ?? 'Failed to resend verification email')
    else setInfo('Verification email sent! Check your inbox.')
    setLoading(false)
  }

  const token = searchParams.get('token')

  if (token) {
    return (
      <div className="text-center space-y-3">
        {loading && <p className="text-sm text-muted-foreground">Verifying your email…</p>}
        {error && <p className="text-sm text-destructive">{error}</p>}
        {info && <p className="text-sm text-green-500">{info}</p>}
      </div>
    )
  }

  return (
    <>
      <p className="text-sm text-muted-foreground text-center">
        Didn&apos;t receive the email? Enter your address to resend.
      </p>
      <form onSubmit={handleResend} className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="you@example.com"
            className="w-full rounded-lg border border-border/60 bg-background/50 px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        {info && <p className="text-sm text-green-500">{info}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
        >
          {loading ? 'Sending…' : 'Resend verification email'}
        </button>
      </form>
    </>
  )
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-background via-background to-muted/30 p-4">
      <div className="w-full max-w-md rounded-2xl border border-border/50 bg-background/60 backdrop-blur-xl shadow-2xl p-8 space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Verify your email</h1>
          <p className="text-sm text-muted-foreground">Check your inbox for a verification link</p>
        </div>
        <Suspense fallback={<p className="text-sm text-muted-foreground text-center">Loading…</p>}>
          <VerifyEmailContent />
        </Suspense>
        <p className="text-center text-sm text-muted-foreground">
          <Link href="/auth/sign-in" className="text-primary hover:underline font-medium">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
