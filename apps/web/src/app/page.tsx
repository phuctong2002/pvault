/**
 * Homepage (T-12 — component showcase).
 * T-13 will replace this with real API data and move it into (public)/
 * once the prompt-list page is the primary entry point.
 */
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { OutputTypeBadge } from '@/components/prompt/OutputTypeBadge'
import { PromptCard } from '@/components/prompt/PromptCard'
import { SkeletonCard } from '@/components/prompt/SkeletonCard'
import { TagBadge } from '@/components/prompt/TagBadge'
import type { PromptListItem, TagResponse } from '@/types/api'

// ---------------------------------------------------------------------------
// Demo fixtures — removed in T-13 when real API data flows in
// ---------------------------------------------------------------------------

const DEMO_TAGS: TagResponse[] = [
  { id: 1, name: 'Landscape', color: '#22c55e', prompt_count: 12, created_at: '' },
  { id: 2, name: 'Cinematic', color: '#3b82f6', prompt_count: 8, created_at: '' },
  { id: 3, name: 'Photography', color: '#f59e0b', prompt_count: 15, created_at: '' },
  { id: 4, name: 'Nature', color: null, prompt_count: 20, created_at: '' },
]

const DEMO_PROMPTS: PromptListItem[] = [
  {
    id: 1,
    title: 'Cinematic Landscape Photography — Golden Hour',
    content_excerpt:
      'A breathtaking cinematic landscape, golden hour lighting, misty mountains in the background, 8K resolution, shot on Hasselblad, bokeh foreground flora, hyper-realistic.',
    output_type: 'image',
    status: 'published',
    thumbnail_url: null,
    tags: DEMO_TAGS,
    created_at: '2026-01-01T12:00:00Z',
    updated_at: '2026-01-01T12:00:00Z',
  },
  {
    id: 2,
    title: 'Cyberpunk Megacity at Night',
    content_excerpt:
      'A neon-lit futuristic megacity at night, cyberpunk aesthetic, flying cars, holographic advertisements, rain-soaked streets reflecting neon lights, Blade Runner vibes.',
    output_type: 'video',
    status: 'published',
    thumbnail_url: null,
    tags: [
      { id: 5, name: 'Cyberpunk', color: '#a855f7', prompt_count: 6, created_at: '' },
      { id: 6, name: 'City', color: '#6366f1', prompt_count: 10, created_at: '' },
    ],
    created_at: '2026-01-02T12:00:00Z',
    updated_at: '2026-01-02T12:00:00Z',
  },
  {
    id: 3,
    title: 'Viral 60-Second Product Review Script',
    content_excerpt:
      'Write a compelling 60-second product review script for social media. Hook the audience in the first 3 seconds, address the top 3 pain points, demonstrate the solution, include a clear CTA.',
    output_type: 'text',
    status: 'published',
    thumbnail_url: null,
    tags: [
      { id: 7, name: 'Marketing', color: '#ef4444', prompt_count: 5, created_at: '' },
      { id: 8, name: 'Copywriting', color: null, prompt_count: 7, created_at: '' },
    ],
    created_at: '2026-01-03T12:00:00Z',
    updated_at: '2026-01-03T12:00:00Z',
  },
  {
    id: 4,
    title: 'Minimalist Tech Startup Logo',
    content_excerpt:
      'Design a minimalist logo for a tech startup called "Nexus". Use geometric shapes, single colour accent on white, suitable for both print and digital use, SVG-clean lines.',
    output_type: 'logo',
    status: 'published',
    thumbnail_url: null,
    tags: [
      { id: 9, name: 'Branding', color: '#0ea5e9', prompt_count: 9, created_at: '' },
    ],
    created_at: '2026-01-04T12:00:00Z',
    updated_at: '2026-01-04T12:00:00Z',
  },
  {
    id: 5,
    title: 'Movie Poster — Psychological Thriller',
    content_excerpt:
      'A dramatic movie poster for a psychological thriller. Dark desaturated colour palette, lone figure silhouette against an eerie moon, distorted shadows, fog, title at the bottom in serif font.',
    output_type: 'poster',
    status: 'published',
    thumbnail_url: null,
    tags: [
      { id: 10, name: 'Film', color: '#78716c', prompt_count: 4, created_at: '' },
      { id: 11, name: 'Dark', color: '#1e293b', prompt_count: 11, created_at: '' },
    ],
    created_at: '2026-01-05T12:00:00Z',
    updated_at: '2026-01-05T12:00:00Z',
  },
]

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="flex-1">
        {/* ── Hero ──────────────────────────────────────────────────── */}
        <section className="border-b bg-gradient-to-br from-primary/5 via-background to-background py-16">
          <div className="mx-auto max-w-2xl px-4 text-center">
            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Thư viện AI Prompt
            </h1>
            <p className="mt-4 text-lg text-muted-foreground">
              Khám phá hàng trăm prompt chất lượng cao cho hình ảnh, video,
              văn bản, logo và poster.
            </p>

            {/* Badge showcase */}
            <div className="mt-8 flex flex-wrap justify-center gap-2">
              {(['image', 'video', 'text', 'logo', 'poster'] as const).map(
                (t) => (
                  <OutputTypeBadge key={t} type={t} />
                ),
              )}
            </div>

            {/* Tag badge showcase */}
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {DEMO_TAGS.map((tag) => (
                <TagBadge key={tag.id} tag={tag} size="md" />
              ))}
            </div>
          </div>
        </section>

        {/* ── Prompt grid ───────────────────────────────────────────── */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <h2 className="mb-6 text-xl font-semibold text-foreground">
            Prompt nổi bật
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {DEMO_PROMPTS.map((prompt) => (
              <PromptCard key={prompt.id} prompt={prompt} />
            ))}
            {/* Loading skeleton demo */}
            <SkeletonCard />
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
