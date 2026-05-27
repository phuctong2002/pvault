import Link from 'next/link'
import { Layers, Search } from 'lucide-react'

import { MobileMenu } from './MobileMenu'

// ---------------------------------------------------------------------------
// Desktop nav links
// ---------------------------------------------------------------------------

const NAV_LINKS = [{ href: '/prompts', label: 'Khám phá' }]

// ---------------------------------------------------------------------------
// Header — Server Component (MobileMenu is the only client island)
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
        {/* GET form → /prompts?q=... — no JS required */}
        <form action="/prompts" method="GET" className="flex-1" role="search">
          <div className="relative mx-auto max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <input
              type="search"
              name="q"
              placeholder="Tìm kiếm prompt…"
              aria-label="Tìm kiếm prompt"
              className="h-9 w-full rounded-full border bg-muted/50 pl-9 pr-4 text-sm outline-none ring-offset-background placeholder:text-muted-foreground focus:bg-background focus:ring-2 focus:ring-ring focus:ring-offset-2"
            />
          </div>
        </form>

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
