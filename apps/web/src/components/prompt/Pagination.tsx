/**
 * Pagination — Server Component.
 * Builds page links preserving all existing URL params (q, output_types, tag_ids, …).
 * No client JavaScript needed.
 */
import Link from 'next/link'

import { Ti } from '@/lib/icons'
import { cn } from '@/lib/utils'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export function getPageRange(current: number, total: number): (number | 'dots')[] {
  if (total <= 1) return []
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)

  const delta = 2
  const left = Math.max(2, current - delta)
  const right = Math.min(total - 1, current + delta)

  const items: (number | 'dots')[] = [1]

  if (left > 2) items.push('dots')
  for (let i = left; i <= right; i++) items.push(i)
  if (right < total - 1) items.push('dots')
  items.push(total)

  return items
}

function pageUrl(
  searchParams: Record<string, string | string[] | undefined>,
  targetPage: number
): string {
  const sp = new URLSearchParams()

  for (const [key, val] of Object.entries(searchParams)) {
    if (key === 'page') continue
    if (Array.isArray(val)) val.forEach((v) => sp.append(key, v))
    else if (val !== undefined) sp.set(key, val)
  }

  if (targetPage > 1) sp.set('page', String(targetPage))

  const qs = sp.toString()
  return qs ? `/?${qs}` : '/'
}

// ---------------------------------------------------------------------------
// Base item styles
// ---------------------------------------------------------------------------

const base =
  'inline-flex h-9 min-w-[2.25rem] items-center justify-center rounded-md px-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c47d5a]'

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface PaginationProps {
  page: number
  total_pages: number
  searchParams: Record<string, string | string[] | undefined>
  className?: string
}

export function Pagination({ page, total_pages, searchParams, className }: PaginationProps) {
  if (total_pages <= 1) return null

  const range = getPageRange(page, total_pages)
  const hasPrev = page > 1
  const hasNext = page < total_pages

  return (
    <nav
      aria-label="Phân trang"
      className={cn('flex flex-wrap items-center justify-center gap-1', className)}
    >
      {/* Prev */}
      {hasPrev ? (
        <Link
          href={pageUrl(searchParams, page - 1)}
          aria-label="Trang trước"
          className={cn(
            base,
            'border border-[rgba(0,0,0,0.08)] bg-background hover:bg-muted hover:text-foreground'
          )}
        >
          <Ti name="chevron-left" className="text-base" aria-hidden />
          <span className="ml-1 hidden sm:inline">Trước</span>
        </Link>
      ) : (
        <span
          aria-disabled
          className={cn(base, 'cursor-not-allowed border border-[rgba(0,0,0,0.08)] opacity-40')}
        >
          <Ti name="chevron-left" className="text-base" aria-hidden />
          <span className="ml-1 hidden sm:inline">Trước</span>
        </span>
      )}

      {/* Page numbers */}
      {range.map((item, idx) =>
        item === 'dots' ? (
          <span
            key={`dots-${idx}`}
            className="inline-flex h-9 w-9 items-center justify-center text-sm text-muted-foreground"
            aria-hidden
          >
            …
          </span>
        ) : (
          <Link
            key={item}
            href={pageUrl(searchParams, item)}
            aria-label={`Trang ${item}`}
            aria-current={item === page ? 'page' : undefined}
            className={cn(
              base,
              item === page
                ? 'pointer-events-none bg-[#2c2a25] font-semibold text-[#f8f6f1]'
                : 'border border-[rgba(0,0,0,0.08)] bg-background hover:bg-muted hover:text-foreground'
            )}
          >
            {item}
          </Link>
        )
      )}

      {/* Next */}
      {hasNext ? (
        <Link
          href={pageUrl(searchParams, page + 1)}
          aria-label="Trang tiếp"
          className={cn(
            base,
            'border border-[rgba(0,0,0,0.08)] bg-background hover:bg-muted hover:text-foreground'
          )}
        >
          <span className="mr-1 hidden sm:inline">Tiếp</span>
          <Ti name="chevron-right" className="text-base" aria-hidden />
        </Link>
      ) : (
        <span
          aria-disabled
          className={cn(base, 'cursor-not-allowed border border-[rgba(0,0,0,0.08)] opacity-40')}
        >
          <span className="mr-1 hidden sm:inline">Tiếp</span>
          <Ti name="chevron-right" className="text-base" aria-hidden />
        </span>
      )}

      {/* Page summary — visible on mobile */}
      <span className="w-full text-center text-xs text-muted-foreground sm:hidden">
        Trang {page} / {total_pages}
      </span>
    </nav>
  )
}
