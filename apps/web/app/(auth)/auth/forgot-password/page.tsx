import { Button } from '@repo/ui/components/button'
import type { Metadata } from 'next'
import Link from 'next/link'
import { AuthCard } from '../auth-card'

export const metadata: Metadata = {
  title: 'Forgot password | Omnia OS'
}

const STEPS = [
  <>
    Sign in with the <span className="font-medium text-foreground">Google</span> or{' '}
    <span className="font-medium text-foreground">GitHub</span> account linked to Omnia.
  </>,
  <>
    Open <span className="font-medium text-foreground">Settings &gt; Security</span>.
  </>,
  <>Set a new password. Your username and the new password work from then on.</>
]

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title="Forgot your password?"
      description="Omnia doesn't send reset emails yet. Here's how to get back in."
    >
      <ol className="space-y-3 text-sm text-muted-foreground">
        {STEPS.map((step, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed, ordered steps
          <li key={index} className="flex gap-3">
            <span
              aria-hidden
              className="flex size-6 shrink-0 items-center justify-center rounded-full border bg-surface-sunken text-xs font-medium text-foreground tabular-nums"
            >
              {index + 1}
            </span>
            <span className="pt-0.5">{step}</span>
          </li>
        ))}
      </ol>

      <p className="text-sm text-muted-foreground">
        No Google or GitHub account linked? See the contact details in the{' '}
        <Link href="/terms-of-service" className="text-primary underline-offset-4 hover:underline">
          Terms of Service
        </Link>
        .
      </p>

      <Button asChild className="w-full">
        <Link href="/auth/sign-in">Back to sign in</Link>
      </Button>
    </AuthCard>
  )
}
