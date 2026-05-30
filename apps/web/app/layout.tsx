import type { Metadata } from 'next'
import './globals.css'
import { Inter } from 'next/font/google'
import { Toaster } from 'sonner'
import { LiquidBackground } from '@/components/liquid-background'
import { Providers } from '@/components/providers'
import { ThemeProvider } from '@/components/theme-provider'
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
      <head />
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
