import Image from 'next/image'
import Link from 'next/link'

import type { PromptListItem } from '@/types/api'
import { Ti } from '@/lib/icons'
import { CopyButton } from './CopyButton'
import { TagBadge } from './TagBadge'
import { CategoryBadge } from './CategoryBadge'
import { OUTPUT_TYPE_META } from './OutputTypeBadge'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const MAX_VISIBLE_TAGS = 3

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface PromptCardProps {
  prompt: PromptListItem
  /** When provided, wraps the card in a Link for direct navigation (homepage). */
  href?: string
  /** When provided, triggers modal open on click (gallery). */
  onClick?: () => void
}

export function PromptCard({ prompt, href, onClick }: PromptCardProps) {
  const visibleTags = prompt.tags.slice(0, MAX_VISIBLE_TAGS)
  const hiddenCount = prompt.tags.length - MAX_VISIBLE_TAGS
  const categoryColor = OUTPUT_TYPE_META[prompt.output_type]?.color ?? '#c47d5a'

  const inner = (
    <article className="masonry-item group relative cursor-pointer overflow-hidden rounded-[14px] bg-white shadow-sm transition-all duration-200 hover:-translate-y-[2px] hover:shadow-[0_8px_24px_rgba(0,0,0,0.07)]">
      {/* ── Image ────────────────────────────────────────────────────── */}
      <div className="relative w-full overflow-hidden">
        {prompt.thumbnail_url ? (
          <Image
            src={prompt.thumbnail_url}
            alt={prompt.title}
            width={400}
            height={0}
            sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, (max-width: 1200px) 25vw, (max-width: 1600px) 20vw, 16vw"
            className="block h-auto w-full"
            loading="lazy"
            unoptimized
          />
        ) : (
          <div className="flex aspect-[3/4] w-full items-center justify-center bg-muted">
            <Ti name="photo" className="text-2xl text-muted-foreground/30" />
          </div>
        )}
      </div>

      {/* ── Category badge (top-left) ─────────────────────────────────── */}
      <div className="absolute left-[10px] top-[10px]">
        <CategoryBadge type={prompt.output_type} />
      </div>

      {/* ── Step count badge (top-right) ──────────────────────────────── */}
      <div className="absolute right-[10px] top-[10px] flex items-center gap-1 rounded-full bg-[#2c2a25] px-2 py-0.5 font-mono text-[10px] font-medium text-white">
        <Ti name="layers-subtract" className="text-[10px]" />1 bước
      </div>

      {/* ── Hover overlay ─────────────────────────────────────────────── */}
      <div className="absolute inset-0 flex items-center justify-center gap-3 rounded-[14px] bg-white/50 opacity-0 backdrop-blur-[4px] transition-opacity duration-200 group-hover:opacity-100">
        {/* View button */}
        <button
          type="button"
          className="flex h-[38px] w-[38px] items-center justify-center rounded-full border border-[rgba(0,0,0,0.12)] bg-white text-[#2c2a25] shadow-sm transition-transform hover:scale-105"
          aria-label="Xem chi tiết"
        >
          <Ti name="eye" className="text-base" />
        </button>
        {/* Copy button */}
        <CopyButton text={prompt.content_excerpt} variant="circular" />
      </div>

      {/* ── Circular copy button (always visible) ─────────────────────── */}
      <div className="absolute right-[10px] top-[44px] opacity-0 transition-opacity duration-200 group-hover:opacity-100">
        <CopyButton text={prompt.content_excerpt} variant="circular" />
      </div>

      {/* ── Footer ────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-1.5 p-3">
        <p className="line-clamp-2 text-[14px] font-semibold leading-snug text-foreground">
          {prompt.title}
        </p>
        <div className="flex items-center gap-2">
          {prompt.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {visibleTags.map((tag) => (
                <TagBadge key={tag.id} tag={tag} variant="tool" categoryColor={categoryColor} />
              ))}
              {hiddenCount > 0 && (
                <span className="inline-flex items-center rounded-[8px] px-[6px] py-[2px] font-mono text-[10px] text-muted-foreground">
                  +{hiddenCount}
                </span>
              )}
            </div>
          )}
          {prompt.tags.length === 0 && (
            <span className="font-mono text-[11px] text-muted-foreground">
              {OUTPUT_TYPE_META[prompt.output_type]?.label ?? ''}
            </span>
          )}
        </div>
        {/* Output count tag */}
        <div className="flex items-center gap-1">
          <span
            className="inline-flex items-center rounded-[8px] px-[6px] py-[2px] font-mono text-[10px] font-medium leading-none"
            style={{
              backgroundColor: `${categoryColor}0d`,
              color: categoryColor,
            }}
          >
            {OUTPUT_TYPE_META[prompt.output_type]?.label ?? prompt.output_type}
          </span>
        </div>
      </div>
    </article>
  )

  if (onClick) {
    return (
      <div
        onClick={onClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onClick()
        }}
      >
        {inner}
      </div>
    )
  }

  if (href) {
    return <Link href={href}>{inner}</Link>
  }

  return <Link href={`/prompts/${prompt.id}`}>{inner}</Link>
}
