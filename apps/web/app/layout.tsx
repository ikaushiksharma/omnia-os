import type { Metadata } from 'next'
import './globals.css'
import { Inter } from 'next/font/google'
import { Toaster } from 'sonner'
import { LiquidBackground } from '@/components/liquid-background'
import { Providers } from '@/components/providers'
import { ThemeProvider } from '@/components/theme-provider'
import { THEME_INIT_SCRIPT } from '@/lib/theme-presets'
export const metadata: Metadata = {
  title: 'Omnia OS',
  description:
    'Omnia OS: Your unified lifestyle dashboard. Track, search, and manage your digital life in one place.'
}

const font = Inter({
  subsets: ['latin'],
  weight: ['100', '200', '300', '400', '500', '600', '700', '800', '900']
})

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={font.className}>
      <head>
        {/* Applies the stored preset before first paint. next-themes does the
            same for the light/dark class; this covers data-theme. */}
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: static, build-time constant */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="antialiased">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <Providers>
            <LiquidBackground />
            {children}
            <Toaster richColors position="bottom-right" />
          </Providers>
        </ThemeProvider>
      </body>
    </html>
  )
}
