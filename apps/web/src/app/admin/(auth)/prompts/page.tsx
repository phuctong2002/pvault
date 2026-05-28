/**
 * T-19 — Admin prompt list page.
 * Server Component — fetches initial data, passes to client table.
 */
import type { Metadata } from 'next'
import { cookies } from 'next/headers'

import { PromptTableClient } from '@/components/admin/prompts/PromptTableClient'
import { API_INTERNAL_URL } from '@/lib/constants'
import type { PaginatedResponse, PromptListItem } from '@/types/api'

export const metadata: Metadata = {
  title: 'Quản lý Prompts — Admin',
  robots: { index: false, follow: false },
}

interface PromptsPageProps {
  searchParams: Record<string, string | string[] | undefined>
}

async function fetchAdminPrompts(
  token: string,
  page: number,
  q?: string
): Promise<PaginatedResponse<PromptListItem>> {
  const sp = new URLSearchParams({ page: String(page), page_size: '20' })
  if (q?.trim()) sp.set('q', q.trim())
  const res = await fetch(`${API_INTERNAL_URL}/api/admin/prompts?${sp}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) throw new Error(`Admin prompts fetch failed: ${res.status}`)
  return res.json()
}

export default async function AdminPromptsPage({ searchParams }: PromptsPageProps) {
  const cookieStore = cookies()
  const token = cookieStore.get('access_token')?.value ?? ''
  const page =
    Number(Array.isArray(searchParams.page) ? searchParams.page[0] : (searchParams.page ?? '1')) ||
    1
  const q = typeof searchParams.q === 'string' ? searchParams.q : undefined

  let data: PaginatedResponse<PromptListItem>
  try {
    data = await fetchAdminPrompts(token, page, q)
  } catch {
    data = { items: [], total: 0, page: 1, page_size: 20, total_pages: 1 }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Prompts</h1>

        {/* Search */}
        <form action="/admin/prompts" method="GET">
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Tìm kiếm…"
            className="h-9 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </form>
      </div>

      <PromptTableClient initialData={data} page={page} q={q} />
    </div>
  )
}
