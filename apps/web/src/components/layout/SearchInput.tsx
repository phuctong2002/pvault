'use client'

/**
 * T-15 — Debounced search input for the Header.
 *
 * Uses useSearchParams() to preserve active filter params (output_types,
 * tag_ids) when the user types a new query. Pushes /prompts?q=...&<rest>
 * after 300ms of inactivity and resets the page param.
 *
 * Must be wrapped in <Suspense> by the caller because useSearchParams()
 * opts the subtree out of static pre-rendering.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Search, X } from 'lucide-react'

import { cn } from '@/lib/utils'

// ---------------------------------------------------------------------------
// Debounced client component
// ---------------------------------------------------------------------------

export function SearchInput() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const currentQ = searchParams.get('q') ?? ''

  const [value, setValue] = useState(currentQ)
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined)

  // Sync local state when URL changes externally (back/forward).
  useEffect(() => {
    setValue(currentQ)
  }, [currentQ])

  // Cleanup pending timer on unmount.
  useEffect(() => {
    return () => clearTimeout(timerRef.current)
  }, [])

  const pushUrl = useCallback(
    (q: string) => {
      clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => {
        // Clone current params — preserves output_types, tag_ids, etc.
        const sp = new URLSearchParams(searchParams.toString())
        if (q.trim()) {
          sp.set('q', q.trim())
        } else {
          sp.delete('q')
        }
        // Always reset to page 1 on a new search.
        sp.delete('page')
        const qs = sp.toString()
        router.push(qs ? `/prompts?${qs}` : '/prompts')
      }, 300)
    },
    [router, searchParams],
  )

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const v = e.target.value
    setValue(v)
    pushUrl(v)
  }

  function handleClear() {
    clearTimeout(timerRef.current)
    setValue('')
    const sp = new URLSearchParams(searchParams.toString())
    sp.delete('q')
    sp.delete('page')
    const qs = sp.toString()
    router.push(qs ? `/prompts?${qs}` : '/prompts')
  }

  return (
    <div className="relative mx-auto max-w-md">
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <input
        type="search"
        value={value}
        onChange={handleChange}
        placeholder="Tìm kiếm prompt…"
        aria-label="Tìm kiếm prompt"
        autoComplete="off"
        className={cn(
          'h-9 w-full rounded-full border bg-muted/50 pl-9 text-sm outline-none',
          'ring-offset-background placeholder:text-muted-foreground',
          'focus:bg-background focus:ring-2 focus:ring-ring focus:ring-offset-2',
          value ? 'pr-8' : 'pr-4',
        )}
      />
      {value && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Xoá tìm kiếm"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground transition-colors hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" aria-hidden />
        </button>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Static fallback (shown while SearchInput hydrates, or if JS is disabled)
// ---------------------------------------------------------------------------

export function SearchInputFallback() {
  return (
    <form action="/prompts" method="GET" role="search" className="relative mx-auto max-w-md">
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
    </form>
  )
}
