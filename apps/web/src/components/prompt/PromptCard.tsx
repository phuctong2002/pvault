import Image from 'next/image'
import Link from 'next/link'
import { ImageIcon } from 'lucide-react'

import type { PromptListItem } from '@/types/api'
import { CopyButton } from './CopyButton'

// PromptListItem has content_excerpt for display; the card links to the
// detail page for the full prompt. We pass content_excerpt to CopyButton
// only as a quick-copy shortcut — the detail page copies the full content.
import { OutputTypeBadge } from './OutputTypeBadge'
import { TagBadge } from './TagBadge'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Max tags shown inline; the rest are collapsed to "+N". */
const MAX_VISIBLE_TAGS = 3

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface PromptCardProps {
  prompt: PromptListItem
}

export function PromptCard({ prompt }: PromptCardProps) {
  const visibleTags = prompt.tags.slice(0, MAX_VISIBLE_TAGS)
  const hiddenCount = prompt.tags.length - MAX_VISIBLE_TAGS

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition-shadow hover:shadow-md">
      {/* ── Thumbnail ─────────────────────────────────────────────────── */}
      <Link
        href={`/prompts/${prompt.id}`}
        className="relative block aspect-video overflow-hidden bg-muted"
        tabIndex={-1}
        aria-hidden
      >
        {prompt.thumbnail_url ? (
          <Image
            src={prompt.thumbnail_url}
            alt={prompt.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          /* Placeholder when no thumbnail */
          <div className="flex h-full w-full items-center justify-center">
            <ImageIcon className="h-10 w-10 text-muted-foreground/25" />
          </div>
        )}

        {/* Output type badge — overlaid top-right */}
        <div className="absolute right-2 top-2 drop-shadow-sm">
          <OutputTypeBadge type={prompt.output_type} />
        </div>
      </Link>

      {/* ── Body ──────────────────────────────────────────────────────── */}
      <div className="flex flex-1 flex-col gap-3 p-4">
        {/* Title */}
        <Link href={`/prompts/${prompt.id}`}>
          <h2 className="line-clamp-2 text-sm font-semibold leading-snug text-card-foreground transition-colors hover:text-primary">
            {prompt.title}
          </h2>
        </Link>

        {/* Excerpt */}
        <p className="line-clamp-3 flex-1 text-xs leading-relaxed text-muted-foreground">
          {prompt.content_excerpt}
        </p>

        {/* Tags */}
        {prompt.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {visibleTags.map((tag) => (
              <TagBadge key={tag.id} tag={tag} size="sm" />
            ))}
            {hiddenCount > 0 && (
              <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                +{hiddenCount}
              </span>
            )}
          </div>
        )}

        {/* Footer — copy button right-aligned */}
        <div className="mt-auto flex items-center justify-end border-t pt-3">
          <CopyButton text={prompt.content_excerpt} />
        </div>
      </div>
    </article>
  )
}
