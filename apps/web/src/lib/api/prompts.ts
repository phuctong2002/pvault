/**
 * Server-side API calls for prompts.
 * These functions run only on the server (Server Components, generateMetadata).
 * They call FastAPI directly via API_INTERNAL_URL, bypassing the Next.js proxy.
 */
import { API_INTERNAL_URL } from '@/lib/constants'
import type {
  OutputType,
  PaginatedResponse,
  PromptListItem,
  PromptResponse,
} from '@/types/api'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface PromptQueryParams {
  page?: number
  page_size?: number
  output_types?: OutputType[]
  tag_ids?: number[]
  q?: string
}

// ---------------------------------------------------------------------------
// fetch helpers
// ---------------------------------------------------------------------------

function buildPromptListUrl(params: PromptQueryParams): string {
  const sp = new URLSearchParams()
  sp.set('page', String(params.page ?? 1))
  sp.set('page_size', String(params.page_size ?? 20))

  if (params.output_types?.length) {
    params.output_types.forEach((t) => sp.append('output_types', t))
  }
  if (params.tag_ids?.length) {
    params.tag_ids.forEach((id) => sp.append('tag_ids', String(id)))
  }
  if (params.q?.trim()) {
    sp.set('q', params.q.trim())
  }

  return `${API_INTERNAL_URL}/api/prompts?${sp.toString()}`
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Fetch a paginated list of published prompts.
 * Cached for 60 seconds (ISR-style) — unique URL = unique cache entry.
 */
export async function getPrompts(
  params: PromptQueryParams = {},
): Promise<PaginatedResponse<PromptListItem>> {
  const url = buildPromptListUrl(params)

  const res = await fetch(url, {
    next: { revalidate: 60 },
  })

  if (!res.ok) {
    throw new Error(
      `Failed to fetch prompts (${res.status}): ${await res.text().catch(() => '')}`,
    )
  }

  return res.json() as Promise<PaginatedResponse<PromptListItem>>
}

/**
 * Fetch a single published prompt by ID.
 * Returns null if not found (404) or not published.
 * Cached for 60 seconds.
 */
export async function getPromptById(
  id: number,
): Promise<PromptResponse | null> {
  const res = await fetch(`${API_INTERNAL_URL}/api/prompts/${id}`, {
    next: { revalidate: 60 },
  })

  if (res.status === 404) return null

  if (!res.ok) {
    throw new Error(`Failed to fetch prompt ${id}: ${res.status}`)
  }

  return res.json() as Promise<PromptResponse>
}
