import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { BrandMark } from '@/components/brand-mark'

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="sticky top-0 z-10 border-b bg-background">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-md text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <BrandMark className="size-6" />
            Omnia
          </Link>
          <Link
            href="/"
            className="flex items-center gap-1.5 rounded-md text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Back to Omnia
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        {children}
      </main>
      <footer className="border-t">
        <div className="mx-auto flex max-w-3xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <span>© 2026 Omnia OS</span>
          <div className="flex items-center gap-4">
            <Link href="/privacy-policy" className="hover:text-foreground hover:underline">
              Privacy Policy
            </Link>
            <Link href="/terms-of-service" className="hover:text-foreground hover:underline">
              Terms of Service
            </Link>
            <a
              href="https://github.com/ikaushiksharma"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground hover:underline"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
