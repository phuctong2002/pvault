/**
 * T-16 — Prompt detail page.
 *
 * Route: /prompts/[id]
 * Server Component — ISR 60s.
 *
 * Renders differently by output_type:
 *   image / logo / poster  →  MediaGallery (grid + lightbox)
 *   video                  →  HTML5 <video> player
 *   text                   →  prompt content only (no media section)
 *
 * Below the content: metadata table + up to 4 related prompts.
 */
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Script from 'next/script'
import { Calendar, ChevronRight } from 'lucide-react'

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://promptvault.io'

import { MediaGallery } from '@/components/prompt/detail/MediaGallery'
import { CopyButton } from '@/components/prompt/CopyButton'
import { OutputTypeBadge } from '@/components/prompt/OutputTypeBadge'
import { OUTPUT_TYPE_META } from '@/components/prompt/OutputTypeBadge'
import { PromptCard } from '@/components/prompt/PromptCard'
import { TagBadge } from '@/components/prompt/TagBadge'
import { getPromptById, getPrompts } from '@/lib/api/prompts'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface PromptDetailPageProps {
  params: { id: string }
}

// ---------------------------------------------------------------------------
// SEO
// ---------------------------------------------------------------------------

export async function generateMetadata({ params }: PromptDetailPageProps): Promise<Metadata> {
  const id = Number(params.id)
  if (!Number.isFinite(id) || id <= 0) return {}

  const prompt = await getPromptById(id)
  if (!prompt) return { title: 'Không tìm thấy — PromptVault' }

  const title = `${prompt.title} — PromptVault`
  const description = prompt.content_excerpt

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'article',
      url: `${BASE_URL}/prompts/${prompt.id}`,
      siteName: 'PromptVault',
      ...(prompt.thumbnail_url && {
        images: [{ url: prompt.thumbnail_url, width: 1200, height: 630, alt: prompt.title }],
      }),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(prompt.thumbnail_url && { images: [prompt.thumbnail_url] }),
    },
    alternates: {
      canonical: `${BASE_URL}/prompts/${prompt.id}`,
    },
  }
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default async function PromptDetailPage({ params }: PromptDetailPageProps) {
  const id = Number(params.id)
  if (!Number.isFinite(id) || id <= 0) notFound()

  // Primary fetch — result is deduplicated with generateMetadata's call.
  const prompt = await getPromptById(id)
  if (!prompt) notFound()

  // Related prompts — same output type, exclude current prompt, max 4.
  const relatedData = await getPrompts({
    output_types: [prompt.output_type],
    page_size: 5,
  })
  const related = relatedData.items.filter((p) => p.id !== prompt.id).slice(0, 4)

  // Derived rendering flags
  const { label: typeLabel } = OUTPUT_TYPE_META[prompt.output_type]
  const isImageLike = ['image', 'logo', 'poster'].includes(prompt.output_type)
  const isVideo = prompt.output_type === 'video'

  const mediaFiles = prompt.media_files ?? []
  const mediaImages = mediaFiles.filter(
    (f) => f.file_type !== 'video' && f.file_type !== 'thumbnail'
  )
  const videoFile = mediaFiles.find((f) => f.file_type === 'video')

  const hasMeta =
    prompt.model_suggestion ||
    prompt.temperature !== null ||
    prompt.resolution ||
    prompt.dimensions ||
    prompt.use_case ||
    prompt.style_reference

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-10">
      {/* ── Breadcrumb ────────────────────────────────────────────── */}
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex flex-wrap items-center gap-1 text-sm text-muted-foreground"
      >
        <Link href="/" className="transition-colors hover:text-foreground">
          Trang chủ
        </Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
        <Link
          href={`/prompts?output_types=${prompt.output_type}`}
          className="transition-colors hover:text-foreground"
        >
          {typeLabel}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
        <span className="max-w-xs truncate font-medium text-foreground">{prompt.title}</span>
      </nav>

      {/* ── Header ────────────────────────────────────────────────── */}
      <header className="mb-8">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <OutputTypeBadge type={prompt.output_type} />
          {prompt.tags.map((tag) => (
            <TagBadge key={tag.id} tag={tag} size="sm" />
          ))}
        </div>

        <h1 className="mb-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {prompt.title}
        </h1>

        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" aria-hidden />
            {new Date(prompt.created_at).toLocaleDateString('vi-VN', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </span>
        </div>
      </header>

      {/* ── Media section ─────────────────────────────────────────── */}
      {isVideo && videoFile && (
        <div className="mb-8 overflow-hidden rounded-xl border bg-black shadow-sm">
          <video
            controls
            preload="metadata"
            poster={videoFile.thumbnail_url ?? undefined}
            className="max-h-[540px] w-full"
          >
            <source src={videoFile.url} />
            <p className="p-4 text-center text-sm text-muted-foreground">
              Trình duyệt không hỗ trợ HTML5 video.{' '}
              <a href={videoFile.url} className="underline hover:text-foreground">
                Tải xuống
              </a>
            </p>
          </video>
        </div>
      )}

      {isImageLike && mediaImages.length > 0 && (
        <div className="mb-8">
          <MediaGallery files={mediaImages} title={prompt.title} />
        </div>
      )}

      {/* ── Prompt content ────────────────────────────────────────── */}
      <div className="mb-8 space-y-5">
        <section className="rounded-xl border bg-muted/30 p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Prompt
            </h2>
            <CopyButton text={prompt.content} />
          </div>
          <pre className="whitespace-pre-wrap break-words font-mono text-sm leading-relaxed text-foreground">
            {prompt.content}
          </pre>
        </section>

        {prompt.negative_prompt && (
          <section className="rounded-xl border border-destructive/20 bg-destructive/5 p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                Negative Prompt
              </h2>
              <CopyButton text={prompt.negative_prompt} />
            </div>
            <pre className="whitespace-pre-wrap break-words font-mono text-sm leading-relaxed text-foreground">
              {prompt.negative_prompt}
            </pre>
          </section>
        )}
      </div>

      {/* ── Metadata table ────────────────────────────────────────── */}
      {hasMeta && (
        <section className="mb-10">
          <h2 className="mb-4 text-base font-semibold text-foreground">Thông số kỹ thuật</h2>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {prompt.model_suggestion && <MetaItem label="Model" value={prompt.model_suggestion} />}
            {prompt.temperature !== null && (
              <MetaItem label="Temperature" value={String(prompt.temperature)} />
            )}
            {prompt.resolution && <MetaItem label="Resolution" value={prompt.resolution} />}
            {prompt.dimensions && <MetaItem label="Dimensions" value={prompt.dimensions} />}
            {prompt.use_case && <MetaItem label="Use case" value={prompt.use_case} />}
            {prompt.style_reference && (
              <MetaItem label="Style reference" value={prompt.style_reference} />
            )}
          </dl>
        </section>
      )}

      {/* ── Related prompts ───────────────────────────────────────── */}
      {related.length > 0 && (
        <section>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-bold text-foreground">Prompt liên quan</h2>
            <Link
              href={`/prompts?output_types=${prompt.output_type}`}
              className="text-sm text-primary transition-colors hover:underline"
            >
              Xem thêm →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <PromptCard key={p.id} prompt={p} />
            ))}
          </div>
        </section>
      )}

      {/* ── JSON-LD structured data (T-30) ────────────────────────── */}
      <Script
        id={`jsonld-prompt-${prompt.id}`}
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: prompt.title,
            description: prompt.content_excerpt,
            url: `${BASE_URL}/prompts/${prompt.id}`,
            datePublished: prompt.created_at,
            dateModified: prompt.updated_at ?? prompt.created_at,
            publisher: {
              '@type': 'Organization',
              name: 'PromptVault',
              url: BASE_URL,
            },
            ...(prompt.thumbnail_url && {
              image: { '@type': 'ImageObject', url: prompt.thumbnail_url },
            }),
            keywords: prompt.tags.map((t) => t.name).join(', '),
          }),
        }}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Small helper — no need for a separate file
// ---------------------------------------------------------------------------

function MetaItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-card p-3.5">
      <dt className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="break-words text-sm font-medium text-foreground">{value}</dd>
    </div>
  )
}
