export const OUTPUT_TYPES = ['image', 'video', 'text', 'logo', 'poster'] as const
export type OutputType = (typeof OUTPUT_TYPES)[number]

export const OUTPUT_TYPE_LABELS: Record<OutputType, string> = {
  image: 'Image',
  video: 'Video',
  text: 'Text',
  logo: 'Logo',
  poster: 'Poster',
}

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'

export const ITEMS_PER_PAGE = 20
