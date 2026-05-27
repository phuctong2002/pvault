import { Suspense } from 'react'
import Link from 'next/link'
import { Layers } from 'lucide-react'

import { MobileMenu } from './MobileMenu'
import { SearchInput, SearchInputFallback } from './SearchInput'

// ---------------------------------------------------------------------------
// Desktop nav links
// ---------------------------------------------------------------------------

const NAV_LINKS = [{ href: '/prompts', label: 'Khám phá' }]

// ---------------------------------------------------------------------------
// Header — Server Component
// SearchInput is a client island wrapped in Suspense so useSearchParams()
// doesn't force the whole layout into dynamic rendering.
// ---------------------------------------------------------------------------

export function Header() {
  return (
    <header className="sticky top-0 z-30 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:gap-4 sm:px-6">
        {/* ── Logo ─────────────────────────────────────────────────── */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 text-foreground"
          aria-label="PromptVault — Trang chủ"
        >
          <Layers className="h-5 w-5 text-primary" />
          <span className="hidden font-bold sm:inline-block">PromptVault</span>
        </Link>

        {/* ── Search ──────────────────────────────────────────────── */}
        {/*
         * Suspense fallback = static <form> that works without JS.
         * Once hydrated, SearchInput takes over with debounced URL updates
         * that preserve active filter params (output_types, tag_ids).
         */}
        <div className="flex-1">
          <Suspense fallback={<SearchInputFallback />}>
            <SearchInput />
          </Suspense>
        </div>

        {/* ── Desktop nav ─────────────────────────────────────────── */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Điều hướng chính">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* ── Mobile menu (client island) ─────────────────────────── */}
        <MobileMenu />
      </div>
    </header>
  )
}
