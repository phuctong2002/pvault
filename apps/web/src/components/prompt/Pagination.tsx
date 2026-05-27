/**
 * Pagination — Server Component.
 * Builds page links preserving all existing URL params (q, output_types, tag_ids, …).
 * No client JavaScript needed.
 */
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'

import { cn } from '@/lib/utils'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Returns an array of page numbers and 'dots' placeholders to render.
 *
 * Examples (total=10):
 *   current=1  → [1, 2, 3, 4, 'dots', 10]
 *   current=5  → [1, 'dots', 3, 4, 5, 6, 7, 'dots', 10]
 *   current=9  → [1, 'dots', 7, 8, 9, 10]
 *   total=5    → [1, 2, 3, 4, 5]
 */
export function getPageRange(
  current: number,
  total: number,
): (number | 'dots')[] {
  if (total <= 1) return []
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)

  const delta = 2 // pages shown each side of current
  const left = Math.max(2, current - delta)
  const right = Math.min(total - 1, current + delta)

  const items: (number | 'dots')[] = [1]

  if (left > 2) items.push('dots')
  for (let i = left; i <= right; i++) items.push(i)
  if (right < total - 1) items.push('dots')
  items.push(total)

  return items
}

/**
 * Build a URL for a specific page while preserving all other search params.
 */
function pageUrl(
  searchParams: Record<string, string | string[] | undefined>,
  targetPage: number,
): string {
  const sp = new URLSearchParams()

  for (const [key, val] of Object.entries(searchParams)) {
    if (key === 'page') continue
    if (Array.isArray(val)) val.forEach((v) => sp.append(key, v))
    else if (val !== undefined) sp.set(key, val)
  }

  // Omit page=1 from the URL (cleaner canonical)
  if (targetPage > 1) sp.set('page', String(targetPage))

  const qs = sp.toString()
  return qs ? `/prompts?${qs}` : '/prompts'
}

// ---------------------------------------------------------------------------
// Base item styles
// ---------------------------------------------------------------------------

const base =
  'inline-flex h-9 min-w-[2.25rem] items-center justify-center rounded-md px-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface PaginationProps {
  page: number
  total_pages: number
  searchParams: Record<string, string | string[] | undefined>
  className?: string
}

export function Pagination({
  page,
  total_pages,
  searchParams,
  className,
}: PaginationProps) {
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
          className={cn(base, 'border border-input bg-background hover:bg-accent hover:text-accent-foreground')}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden />
          <span className="ml-1 hidden sm:inline">Trước</span>
        </Link>
      ) : (
        <span
          aria-disabled
          className={cn(base, 'cursor-not-allowed border border-input opacity-40')}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden />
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
                ? 'bg-primary text-primary-foreground pointer-events-none'
                : 'border border-input bg-background hover:bg-accent hover:text-accent-foreground',
            )}
          >
            {item}
          </Link>
        ),
      )}

      {/* Next */}
      {hasNext ? (
        <Link
          href={pageUrl(searchParams, page + 1)}
          aria-label="Trang tiếp"
          className={cn(base, 'border border-input bg-background hover:bg-accent hover:text-accent-foreground')}
        >
          <span className="mr-1 hidden sm:inline">Tiếp</span>
          <ChevronRight className="h-4 w-4" aria-hidden />
        </Link>
      ) : (
        <span
          aria-disabled
          className={cn(base, 'cursor-not-allowed border border-input opacity-40')}
        >
          <span className="mr-1 hidden sm:inline">Tiếp</span>
          <ChevronRight className="h-4 w-4" aria-hidden />
        </span>
      )}

      {/* Page summary — visible on mobile where number buttons are limited */}
      <span className="w-full text-center text-xs text-muted-foreground sm:hidden">
        Trang {page} / {total_pages}
      </span>
    </nav>
  )
}
