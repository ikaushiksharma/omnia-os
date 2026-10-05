import Link from 'next/link'
import { BrandMark } from '@/components/brand-mark'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background px-4">
      <main className="flex flex-1 flex-col items-center justify-center py-10">
        <div className="w-full max-w-sm">
          <Link
            href="/"
            className="mx-auto mb-6 flex w-fit items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <BrandMark className="size-7" />
            <span className="text-lg font-semibold tracking-tight">Omnia</span>
          </Link>
          {children}
        </div>
      </main>
      <footer className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 pb-6 text-xs text-muted-foreground">
        <span>© 2026 Omnia OS</span>
        <Link href="/terms-of-service" className="hover:text-foreground hover:underline">
          Terms
        </Link>
        <Link href="/privacy-policy" className="hover:text-foreground hover:underline">
          Privacy
        </Link>
      </footer>
    </div>
  )
}
