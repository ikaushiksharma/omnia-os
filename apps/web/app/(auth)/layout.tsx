import Link from 'next/link'
import { BrandMark } from '@/components/brand-mark'
import { OrbitScene } from '@/components/orbit-scene'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-background p-3 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <OrbitScene />
      <div className="flex flex-col px-1">
        <main className="flex flex-1 flex-col items-center justify-center py-10">
          <div className="animate-rise w-full max-w-sm">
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
    </div>
  )
}
