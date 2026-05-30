import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Toaster } from 'sonner'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  // Prevent compile-time hang when Docker can't reach Google Fonts.
  // Next.js will try to download the font; on failure it falls back to the
  // system font stack defined in tailwind.config.ts (font-sans).
  display: 'swap',
  preload: false,
})

export const metadata: Metadata = {
  title: {
    default: 'PromptVault — AI Prompt Library',
    template: '%s | PromptVault',
  },
  description:
    'Discover, search and copy high-quality AI prompts for images, videos, text, logos and posters.',
  openGraph: {
    type: 'website',
    siteName: 'PromptVault',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="vi" className={inter.variable}>
      <body className="min-h-screen bg-background font-sans antialiased">
        {children}
        <Toaster richColors position="top-right" />
      </body>
    </html>
  )
}
