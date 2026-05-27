/**
 * T-17 — Homepage: Hero + Output-type quick links + Featured prompts.
 *
 * Lives inside the (public) route group so it inherits Header + Footer.
 * Static generation — revalidates when the featured prompts fetch expires (60s).
 */
import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Search, Sparkles } from 'lucide-react'

import { OUTPUT_TYPE_META } from '@/components/prompt/OutputTypeBadge'
import { PromptCard } from '@/components/prompt/PromptCard'
import { getPrompts } from '@/lib/api/prompts'
import { OUTPUT_TYPES } from '@/lib/constants'

// ---------------------------------------------------------------------------
// SEO
// ---------------------------------------------------------------------------

export const metadata: Metadata = {
  title: 'PromptVault — Thư viện AI Prompt chất lượng cao',
  description:
    'Khám phá hàng trăm AI prompt được tuyển chọn cho hình ảnh, video, văn bản, logo và poster. Sao chép và dùng ngay với Midjourney, DALL·E, Stable Diffusion, ChatGPT và nhiều hơn nữa.',
  openGraph: {
    title: 'PromptVault — Thư viện AI Prompt chất lượng cao',
    description:
      'Khám phá hàng trăm AI prompt được tuyển chọn. Sao chép và dùng ngay.',
    type: 'website',
  },
  alternates: {
    canonical: '/',
  },
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default async function HomePage() {
  // 6 newest published prompts — gracefully empty on a fresh install
  let featured: Awaited<ReturnType<typeof getPrompts>>['items'] = []
  try {
    const data = await getPrompts({ page_size: 6 })
    featured = data.items
  } catch {
    // API unavailable at build time — render static shell, hydrate on visit
  }

  return (
    <main>
      {/* ── Hero ────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden border-b bg-gradient-to-b from-primary/5 to-transparent py-20 sm:py-28">
        {/* Decorative blobs */}
        <div
          aria-hidden
          className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-primary/10 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-32 top-0 h-80 w-80 rounded-full bg-secondary/20 blur-3xl"
        />

        <div className="relative mx-auto max-w-3xl px-4 text-center sm:px-6">
          {/* Badge */}
          <div className="mb-5 inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-sm">
            <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden />
            Thư viện Prompt AI chất lượng cao
          </div>

          {/* Heading */}
          <h1 className="mb-5 text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Tìm prompt hoàn hảo{' '}
            <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
              cho mọi dự án AI
            </span>
          </h1>

          <p className="mb-8 text-lg text-muted-foreground sm:text-xl">
            Hàng trăm AI prompt được tuyển chọn cho hình ảnh, video, văn bản,
            logo và poster. Sao chép và dùng ngay với Midjourney, DALL·E,
            Stable Diffusion, ChatGPT và nhiều hơn nữa.
          </p>

          {/* Hero search — static form, no JS required. */}
          {/* Header's SearchInput handles the debounced variant once hydrated. */}
          <form
            action="/prompts"
            method="GET"
            role="search"
            className="relative mx-auto max-w-xl"
          >
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <input
              type="search"
              name="q"
              placeholder="Tìm kiếm prompt… (e.g. cinematic portrait)"
              aria-label="Tìm kiếm prompt"
              autoComplete="off"
              className="h-12 w-full rounded-full border bg-card pl-12 pr-28 text-sm shadow-sm outline-none ring-offset-background placeholder:text-muted-foreground focus:ring-2 focus:ring-ring focus:ring-offset-2"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Tìm kiếm
            </button>
          </form>
        </div>
      </section>

      {/* ── Output-type quick links ───────────────────────────────── */}
      <section className="border-b py-10">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <h2 className="mb-6 text-center text-sm font-semibold uppercase tracking-widest text-muted-foreground">
            Khám phá theo loại
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {OUTPUT_TYPES.map((type) => {
              const { label, Icon, classes } = OUTPUT_TYPE_META[type]
              return (
                <Link
                  key={type}
                  href={`/prompts?output_types=${type}`}
                  className="group flex flex-col items-center gap-2.5 rounded-xl border bg-card p-4 text-center transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-full ${classes}`}
                  >
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="text-sm font-medium text-foreground">
                    {label}
                  </span>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* ── Featured prompts ──────────────────────────────────────── */}
      <section className="py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 flex items-baseline justify-between">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Prompt mới nhất
            </h2>
            <Link
              href="/prompts"
              className="flex items-center gap-1 text-sm font-medium text-primary transition-colors hover:underline"
            >
              Xem tất cả
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>

          {featured.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((prompt) => (
                <PromptCard key={prompt.id} prompt={prompt} />
              ))}
            </div>
          ) : (
            /* Empty state — API unavailable at render time */
            <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed py-16 text-center">
              <p className="text-sm text-muted-foreground">
                Chưa có prompt nào được công khai.
              </p>
              <Link
                href="/prompts"
                className="text-sm font-medium text-primary hover:underline"
              >
                Khám phá danh sách →
              </Link>
            </div>
          )}
        </div>
      </section>
    </main>
  )
}
