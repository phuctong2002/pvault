/**
 * T-13 — Prompt list page (Pinterest-style masonry gallery).
 *
 * Route: /prompts
 * Reads searchParams: page, q, output_types, tag_ids
 * Fetches server-side with 60s revalidation (ISR).
 * Masonry layout using CSS columns.
 * Pagination preserves all active params.
 */
import type { Metadata } from 'next'

import { FilterBar } from '@/components/filters/FilterBar'
import { EmptyState } from '@/components/prompt/EmptyState'
import { Pagination } from '@/components/prompt/Pagination'
import { ITEMS_PER_PAGE } from '@/lib/constants'
import { getPrompts } from '@/lib/api/prompts'
import { getTags } from '@/lib/api/tags'
import type { OutputType } from '@/types/api'
import { PromptGallery } from './PromptGallery'

// ---------------------------------------------------------------------------
// searchParams types
// ---------------------------------------------------------------------------

type RawParams = Record<string, string | string[] | undefined>

interface PromptsPageProps {
  searchParams: RawParams
}

// ---------------------------------------------------------------------------
// Helpers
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

export async function generateMetadata({ searchParams }: PromptsPageProps): Promise<Metadata> {
  const q =
    typeof searchParams.q === 'string' && searchParams.q.trim() ? searchParams.q.trim() : undefined

  const title = q ? `Tìm kiếm "${q}" — PromptVault` : 'Khám phá Prompts — PromptVault'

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
  const page = parsePageParam(searchParams.page)
  const q =
    typeof searchParams.q === 'string' && searchParams.q.trim() ? searchParams.q.trim() : undefined
  const outputTypes = toStringArray(searchParams.output_types) as OutputType[]
  const tagIds = toStringArray(searchParams.tag_ids)
    .map(Number)
    .filter((n) => Number.isFinite(n) && n > 0)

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

  const filterKey = [...outputTypes].sort().join(',') + '|' + [...tagIds].sort().join(',')

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
      {/* ── Page header ───────────────────────────────────────────── */}
      <div className="mb-2 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {q ? (
            <>
              Kết quả cho <span className="text-[#c8f05a]">&ldquo;{q}&rdquo;</span>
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

      {/* ── Filter bar (horizontal pills) ────────────────────────── */}
      <FilterBar
        key={filterKey}
        initialOutputTypes={outputTypes}
        initialTagIds={tagIds}
        initialQuery={q}
        availableTags={availableTags}
      />

      {/* ── Masonry gallery ───────────────────────────────────────── */}
      {items.length === 0 ? (
        <EmptyState query={q} />
      ) : (
        <>
          <PromptGallery items={items} />

          {total_pages > 1 && (
            <div className="mt-10">
              <Pagination page={page} total_pages={total_pages} searchParams={searchParams} />
            </div>
          )}
        </>
      )}
    </div>
  )
}
