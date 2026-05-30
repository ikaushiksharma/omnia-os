import type { Metadata } from 'next'
import Layout from '@/components/layout'

export const metadata: Metadata = {
  title: 'Omnia OS',
  description:
    'Omnia OS: Your unified lifestyle dashboard. Track, search, and manage your digital life in one place.'
}

export default function ProtectedLayout({
  children
}: Readonly<{
  children: React.ReactNode
}>) {
  return <Layout>{children}</Layout>
}
