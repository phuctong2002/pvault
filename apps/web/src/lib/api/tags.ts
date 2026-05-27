/**
 * Server-side API calls for tags.
 */
import { API_INTERNAL_URL } from '@/lib/constants'
import type { TagResponse } from '@/types/api'

/**
 * Fetch all tags with prompt counts.
 * Cached for 120 seconds — tags change rarely.
 */
export async function getTags(): Promise<TagResponse[]> {
  const res = await fetch(`${API_INTERNAL_URL}/api/tags`, {
    next: { revalidate: 120 },
  })

  if (!res.ok) {
    // Non-fatal: tags failing shouldn't break the page
    return []
  }

  return res.json() as Promise<TagResponse[]>
}
