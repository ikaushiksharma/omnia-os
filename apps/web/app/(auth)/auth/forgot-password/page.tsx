import Link from 'next/link'

export default function ForgotPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-background via-background to-muted/30 p-4">
      <div className="w-full max-w-md rounded-2xl border border-border/50 bg-background/60 backdrop-blur-xl shadow-2xl p-8 space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Forgot your password?</h1>
          <p className="text-sm text-muted-foreground">Here's how to get back in</p>
        </div>

        <ol className="space-y-3 text-sm text-muted-foreground list-none">
          <li className="flex gap-3">
            <span className="shrink-0 flex items-center justify-center h-6 w-6 rounded-full bg-primary/10 text-primary text-xs font-semibold">
              1
            </span>
            <span>
              Sign in using your <span className="font-medium text-foreground">Google</span> or{' '}
              <span className="font-medium text-foreground">GitHub</span> account on the sign-in
              page.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="shrink-0 flex items-center justify-center h-6 w-6 rounded-full bg-primary/10 text-primary text-xs font-semibold">
              2
            </span>
            <span>
              Go to <span className="font-medium text-foreground">Settings → Security</span>.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="shrink-0 flex items-center justify-center h-6 w-6 rounded-full bg-primary/10 text-primary text-xs font-semibold">
              3
            </span>
            <span>Set a new password. You can then use it to sign in with your username.</span>
          </li>
        </ol>

        <Link
          href="/auth/sign-in"
          className="block w-full text-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          Back to sign in
        </Link>
      </div>
    </div>
  )
}
