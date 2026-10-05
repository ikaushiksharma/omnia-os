'use client'

import Link from 'next/link'
import { useState } from 'react'
import { signIn } from '@/lib/auth-client'
import { AuthCard } from '../auth-card'
import { SocialButtons, type SocialProvider } from '../social-buttons'

export default function SignUpPage() {
  const [error, setError] = useState('')
  const [pending, setPending] = useState<SocialProvider | null>(null)

  async function handleSocial(provider: SocialProvider) {
    setPending(provider)
    setError('')
    try {
      const { error } = await signIn.social({ provider, callbackURL: '/' })
      if (error) {
        setError(error.message ?? 'Could not start sign up. Please try again.')
        setPending(null)
      }
      // On success the browser is already leaving for the provider.
    } catch {
      setError('Could not reach the server. Check your connection and try again.')
      setPending(null)
    }
  }

  return (
    <AuthCard
      title="Create your account"
      description="Join with Google or GitHub. You can add a username and password in Settings later."
    >
      <SocialButtons pending={pending} onSelect={handleSocial} />

      {error && (
        <p role="alert" className="text-center text-sm text-destructive">
          {error}
        </p>
      )}

      <p className="text-center text-xs text-muted-foreground">
        By creating an account you agree to the{' '}
        <Link
          href="/terms-of-service"
          className="underline underline-offset-4 hover:text-foreground"
        >
          Terms
        </Link>{' '}
        and{' '}
        <Link href="/privacy-policy" className="underline underline-offset-4 hover:text-foreground">
          Privacy Policy
        </Link>
        .
      </p>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link href="/auth/sign-in" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </AuthCard>
  )
}
