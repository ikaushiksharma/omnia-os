import type { Metadata, Viewport } from 'next'
import 'lenis/dist/lenis.css'
import './globals.css'
import { Geist, Geist_Mono } from 'next/font/google'
import { AppToaster } from '@/components/app-toaster'
import { PageSmoothScroll } from '@/components/layout/smooth-scroll'
import { Providers } from '@/components/providers'
import { ThemeBackdrop } from '@/components/theme-backdrop'
import { ThemeProvider } from '@/components/theme-provider'
import { THEME_INIT_SCRIPT } from '@/lib/theme-presets'

export const metadata: Metadata = {
  title: { default: 'Omnia OS', template: '%s · Omnia OS' },
  description: 'Omnia OS: your tasks, notes, habits, calendar and inbox in one calm workspace.'
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f5f5f6' },
    { media: '(prefers-color-scheme: dark)', color: '#0e0f11' }
  ]
}

const sans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const mono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${sans.variable} ${mono.variable}`}>
      <head>
        {/* Applies the stored preset before first paint. next-themes does the
            same for the light/dark class; this covers data-theme and ambient. */}
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: static, build-time constant */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <Providers>
            <PageSmoothScroll />
            <ThemeBackdrop />
            {children}
            <AppToaster />
          </Providers>
        </ThemeProvider>
      </body>
    </html>
  )
}
