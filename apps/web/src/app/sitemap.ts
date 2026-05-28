/**
 * T-30 — Dynamic sitemap.
 * Next.js 14 generates /sitemap.xml from this file at build time.
 * Includes all published prompts + static pages.
 */

import type { MetadataRoute } from 'next'

import { getPrompts } from '@/lib/api/prompts'

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://promptvault.io'

export const revalidate = 3600 // regenerate every hour

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // ── Static pages ─────────────────────────────────────────────────
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: BASE_URL,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${BASE_URL}/prompts`,
      lastModified: new Date(),
      changeFrequency: 'hourly',
      priority: 0.9,
    },
  ]

  // ── Dynamic prompt pages ──────────────────────────────────────────
  // Paginate through all published prompts (max 1 000 for sitemap size)
  const PAGE_SIZE = 100
  const MAX_PAGES = 10
  const promptRoutes: MetadataRoute.Sitemap = []

  try {
    for (let page = 1; page <= MAX_PAGES; page++) {
      const data = await getPrompts({ page, page_size: PAGE_SIZE })
      for (const prompt of data.items) {
        promptRoutes.push({
          url: `${BASE_URL}/prompts/${prompt.id}`,
          lastModified: new Date(prompt.updated_at ?? prompt.created_at),
          changeFrequency: 'weekly',
          priority: 0.7,
        })
      }
      if (page >= data.total_pages) break
    }
  } catch {
    // If API is down during build, return only static routes
  }

  return [...staticRoutes, ...promptRoutes]
}
