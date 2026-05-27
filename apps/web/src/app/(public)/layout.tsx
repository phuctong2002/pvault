/**
 * Public layout — wraps all public-facing pages with Header + Footer.
 * Route group `(public)` is transparent in URLs:
 *   (public)/prompts/page.tsx → /prompts
 *   (public)/prompts/[id]/page.tsx → /prompts/[id]
 */
import type { Metadata } from 'next'

import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'

export const metadata: Metadata = {
  // Override in individual pages with `export const metadata`
}

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  )
}
