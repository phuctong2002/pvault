/**
 * T-13 — Prompt list page.
 *
 * Route: /prompts
 * Reads searchParams: page, q, output_types, tag_ids
 * Fetches server-side with 60s revalidation (ISR).
 * Grid: 1-col mobile → 2-col tablet → 3-col desktop.
 * Pagination preserves all active params.
 */
import type { Metadata } from 'next'

import { EmptyState } from '@/components/prompt/EmptyState'
import { Pagination } from '@/components/prompt/Pagination'
import { PromptCard } from '@/components/prompt/PromptCard'
import { ITEMS_PER_PAGE } from '@/lib/constants'
import { getPrompts } from '@/lib/api/prompts'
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

  // Server-side fetch (ISR 60s)
  const data = await getPrompts({
    page,
    page_size: ITEMS_PER_PAGE,
    output_types: outputTypes.length ? outputTypes : undefined,
    tag_ids: tagIds.length ? tagIds : undefined,
    q,
  })

  const { items, total, total_pages } = data
  const hasFilters = !!q || outputTypes.length > 0 || tagIds.length > 0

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
              {total.toLocaleString('vi-VN')} prompt
              {total > 1 ? '' : ''} · trang {page}/{total_pages}
            </>
          ) : null}
        </p>
      </div>

      {/* ── Content ───────────────────────────────────────────────── */}
      {items.length === 0 ? (
        <EmptyState query={q} />
      ) : (
        <>
          {/* Grid */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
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

      {/* Quick clear-filters hint */}
      {hasFilters && items.length > 0 && (
        <p className="mt-6 text-center text-xs text-muted-foreground">
          Đang lọc kết quả.{' '}
          <a href="/prompts" className="underline hover:text-foreground">
            Xoá bộ lọc
          </a>
        </p>
      )}
    </div>
  )
}
