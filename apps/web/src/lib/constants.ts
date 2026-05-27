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
 * Public-facing API URL (used by client-side fetches and the Next.js proxy rewrite).
 * Set NEXT_PUBLIC_API_URL in .env.local for custom values.
 */
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'

/**
 * Internal API URL — used exclusively by Server Components to bypass the
 * Next.js rewrite proxy and call FastAPI directly over the internal network.
 * In Docker Compose this is typically http://api:8000.
 * Falls back to the public URL for local development outside Docker.
 */
export const API_INTERNAL_URL =
  process.env.API_INTERNAL_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  'http://localhost:8000'

export const ITEMS_PER_PAGE = 20
