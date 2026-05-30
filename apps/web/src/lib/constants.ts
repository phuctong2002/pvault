export const OUTPUT_TYPES = ['image', 'video', 'text', 'logo', 'poster'] as const
export type OutputType = (typeof OUTPUT_TYPES)[number]

export const OUTPUT_TYPE_LABELS: Record<OutputType, string> = {
  image: 'Image',
  video: 'Video',
  text: 'Text',
  logo: 'Logo',
  poster: 'Poster',
}

/**
 * Public-facing API base URL for browser-side fetches.
 *
 * Intentionally defaults to '' (empty string) so all client fetch() calls use
 * relative URLs like '/api/auth/login'.  Next.js rewrites proxy those to the
 * FastAPI service (API_INTERNAL_URL) — keeping everything on the same origin
 * and avoiding CSP connect-src violations.
 *
 * Override with NEXT_PUBLIC_API_URL only when the API lives on a different
 * domain in production (e.g. https://api.promptvault.io).  In that case you
 * must also add that domain to connect-src in next.config.mjs.
 */
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? ''

/**
 * Internal API URL — used exclusively by Server Components to bypass the
 * Next.js rewrite proxy and call FastAPI directly over the internal network.
 * In Docker Compose this is typically http://api:8000.
 * Falls back to the public URL for local development outside Docker.
 */
export const API_INTERNAL_URL =
  process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'

export const ITEMS_PER_PAGE = 20
