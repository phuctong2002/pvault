/**
 * T-13 — Prompt list page.
 * T-14 — Filter bar integration.
 *
 * Route: /prompts
 * Reads searchParams: page, q, output_types, tag_ids
 * Fetches server-side with 60s revalidation (ISR).
 * Grid: 1-col mobile → 2-col tablet → 3-col desktop.
 * Pagination preserves all active params.
 */
import type { Metadata } from 'next'

import { FilterBar } from '@/components/filters/FilterBar'
import { EmptyState } from '@/components/prompt/EmptyState'
import { Pagination } from '@/components/prompt/Pagination'
import { PromptCard } from '@/components/prompt/PromptCard'
import { ITEMS_PER_PAGE } from '@/lib/constants'
import { getPrompts } from '@/lib/api/prompts'
import { getTags } from '@/lib/api/tags'
import type { OutputType } from '@/types/api'

// ---------------------------------------------------------------------------
// searchParams types (Next.js 14 — synchronous)
// ---------------------------------------------------------------------------

type RawParams = Record<string, string | string[] | undefined>

interface PromptsPageProps {
  searchParams: RawParams
}

// ---------------------------------------------------------------------------
// Helpers to normalise raw searchParams
// ---------------------------------------------------------------------------

function toStringArray(val: string | string[] | undefined): string[] {
  if (!val) return []
  return Array.isArray(val) ? val : [val]
}

function parsePageParam(val: string | string[] | undefined): number {
  const n = Number(Array.isArray(val) ? val[0] : val)
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1
}

// ---------------------------------------------------------------------------
// SEO
// ---------------------------------------------------------------------------

export async function generateMetadata({
  searchParams,
}: PromptsPageProps): Promise<Metadata> {
  const q =
    typeof searchParams.q === 'string' && searchParams.q.trim()
      ? searchParams.q.trim()
      : undefined

  const title = q
    ? `Tìm kiếm "${q}" — PromptVault`
    : 'Khám phá Prompts — PromptVault'

  const description =
    'Khám phá hàng trăm AI prompt chất lượng cao cho hình ảnh, video, văn bản, logo và poster. Sao chép và dùng ngay.'

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
    },
    alternates: {
      canonical: '/prompts',
    },
  }
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default async function PromptsPage({ searchParams }: PromptsPageProps) {
  // Parse params
  const page = parsePageParam(searchParams.page)
  const q =
    typeof searchParams.q === 'string' && searchParams.q.trim()
      ? searchParams.q.trim()
      : undefined
  const outputTypes = toStringArray(searchParams.output_types) as OutputType[]
  const tagIds = toStringArray(searchParams.tag_ids)
    .map(Number)
    .filter((n) => Number.isFinite(n) && n > 0)

  // Server-side fetch (ISR 60s) — run in parallel
  const [data, availableTags] = await Promise.all([
    getPrompts({
      page,
      page_size: ITEMS_PER_PAGE,
      output_types: outputTypes.length ? outputTypes : undefined,
      tag_ids: tagIds.length ? tagIds : undefined,
      q,
    }),
    getTags(),
  ])

  const { items, total, total_pages } = data

  // Stable key forces FilterBar to remount when URL filters change externally
  // (e.g. browser back/forward), resetting its local state to match the URL.
  const filterKey =
    [...outputTypes].sort().join(',') + '|' + [...tagIds].sort().join(',')

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      {/* ── Page header ───────────────────────────────────────────── */}
      <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {q ? (
            <>
              Kết quả cho{' '}
              <span className="text-primary">&ldquo;{q}&rdquo;</span>
            </>
          ) : (
            'Khám phá Prompts'
          )}
        </h1>
        <p className="text-sm text-muted-foreground">
          {total > 0 ? (
            <>
              {total.toLocaleString('vi-VN')} prompt · trang {page}/{total_pages}
            </>
          ) : null}
        </p>
      </div>

      {/* ── Two-column layout: filter sidebar + main content ─────── */}
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Filter sidebar */}
        <div className="w-full lg:sticky lg:top-4 lg:w-72 lg:shrink-0">
          <FilterBar
            key={filterKey}
            initialOutputTypes={outputTypes}
            initialTagIds={tagIds}
            initialQuery={q}
            availableTags={availableTags}
          />
        </div>

        {/* Main content */}
        <div className="min-w-0 flex-1">
          {items.length === 0 ? (
            <EmptyState query={q} />
          ) : (
            <>
              {/* Grid */}
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((prompt) => (
                  <PromptCard key={prompt.id} prompt={prompt} />
                ))}
              </div>

              {/* Pagination */}
              {total_pages > 1 && (
                <div className="mt-10">
                  <Pagination
                    page={page}
                    total_pages={total_pages}
                    searchParams={searchParams}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
