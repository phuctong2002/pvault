import { Suspense } from 'react'
import Link from 'next/link'

import { MobileMenu } from './MobileMenu'
import { SearchInput, SearchInputFallback } from './SearchInput'
import { getPrompts } from '@/lib/api/prompts'

// ---------------------------------------------------------------------------
// Header — Server Component
// SearchInput is a client island wrapped in Suspense so useSearchParams()
// doesn't force the whole layout into dynamic rendering.
// ---------------------------------------------------------------------------

export async function Header() {
  // Fetch total prompt count for the counter
  let totalPrompts = 0
  try {
    const data = await getPrompts({ page_size: 1 })
    totalPrompts = data.total
  } catch {
    // Gracefully fall back to no counter
  }

  return (
    <header className="sticky top-0 z-30 w-full border-b border-[rgba(0,0,0,0.05)] bg-[#f8f6f1]/95 backdrop-blur supports-[backdrop-filter]:bg-[#f8f6f1]/60">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:gap-4 sm:px-6">
        {/* ── Logo ─────────────────────────────────────────────────── */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-0 font-accent text-[18px] font-semibold tracking-tight text-foreground"
          aria-label="PromptVault — Trang chủ"
        >
          <span>Prompt</span>
          <span className="text-[#c47d5a]">Vault</span>
        </Link>

        {/* ── Search ──────────────────────────────────────────────── */}
        <div className="flex-1">
          <Suspense fallback={<SearchInputFallback />}>
            <SearchInput />
          </Suspense>
        </div>

        {/* ── Prompt counter ──────────────────────────────────────── */}
        {totalPrompts > 0 && (
          <span className="hidden text-xs text-muted-foreground sm:inline-block">
            {totalPrompts.toLocaleString('vi-VN')} prompts
          </span>
        )}

        {/* ── Mobile menu (client island) ─────────────────────────── */}
        <MobileMenu />
      </div>
    </header>
  )
}
