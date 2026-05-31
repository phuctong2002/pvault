/**
 * Homepage — Pinterest-style masonry gallery.
 *
 * Reads searchParams: page, q, output_types, tag_ids
 * Fetches server-side with 60s revalidation (ISR).
 */
import type { Metadata } from 'next'

import { FilterBar } from '@/components/filters/FilterBar'
import { EmptyState } from '@/components/prompt/EmptyState'
import { Pagination } from '@/components/prompt/Pagination'
import { ITEMS_PER_PAGE } from '@/lib/constants'
import { getPrompts } from '@/lib/api/prompts'
import { getTags } from '@/lib/api/tags'
import type { OutputType } from '@/types/api'
import { PromptGallery } from './prompts/PromptGallery'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type RawParams = Record<string, string | string[] | undefined>

interface HomePageProps {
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

export async function generateMetadata({ searchParams }: HomePageProps): Promise<Metadata> {
  const q =
    typeof searchParams.q === 'string' && searchParams.q.trim() ? searchParams.q.trim() : undefined

  const title = q ? `Tìm kiếm "${q}" — PromptVault` : 'PromptVault — AI Prompt Library'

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
      canonical: '/',
    },
  }
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default async function HomePage({ searchParams }: HomePageProps) {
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
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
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

          <div className="mt-6 text-center text-xs text-muted-foreground">
            {total.toLocaleString('vi-VN')} prompts
          </div>

          {total_pages > 1 && (
            <div className="mt-8">
              <Pagination page={page} total_pages={total_pages} searchParams={searchParams} />
            </div>
          )}
        </>
      )}
    </main>
  )
}
