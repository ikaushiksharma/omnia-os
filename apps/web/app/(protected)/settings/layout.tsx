'use client'

import { PageHeader, pageGutter } from '@repo/ui/components/page-header'
import { cn } from '@repo/ui/lib/utils'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const NAV = [
  { href: '/settings/profile', label: 'Profile' },
  { href: '/settings/security', label: 'Security' },
  { href: '/settings/appearance', label: 'Appearance' }
]

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <div className="mx-auto w-full max-w-3xl pb-12">
      <PageHeader title="Settings" description="Your account, sign-in and how Omnia looks.">
        <nav aria-label="Settings sections" className="-mb-4 flex gap-1 overflow-x-auto border-b">
          {NAV.map(({ href, label }) => {
            const active = pathname === href
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  '-mb-px shrink-0 rounded-t-md border-b-2 px-3 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'border-primary text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                )}
              >
                {label}
              </Link>
            )
          })}
        </nav>
      </PageHeader>
      <div className={cn('flex flex-col gap-6 pt-6', pageGutter)}>{children}</div>
    </div>
  )
}
