'use client'

/**
 * T-14 — Filter bar for /prompts.
 *
 * Manages output-type toggles + tag toggles in local state, then
 * pushes URL updates with a 300ms debounce so rapid multi-select
 * doesn't fire a request per click.
 *
 * Receives initial values from the Server Component (which reads
 * searchParams) — forces a remount via `key` when the server state
 * changes, keeping local state in sync with the URL at all times.
 */

import { useCallback, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronDown, ChevronUp, SlidersHorizontal, X } from 'lucide-react'

import { OUTPUT_TYPE_META } from '@/components/prompt/OutputTypeBadge'
import { TagBadge } from '@/components/prompt/TagBadge'
import { OUTPUT_TYPES } from '@/lib/constants'
import { cn } from '@/lib/utils'
import type { OutputType, TagResponse } from '@/types/api'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Tags shown before the "Show more" fold. */
const TAG_FOLD = 10

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export interface FilterBarProps {
  initialOutputTypes?: OutputType[]
  initialTagIds?: number[]
  /** Current search query — preserved when filter changes update the URL. */
  initialQuery?: string
  availableTags: TagResponse[]
}

export function FilterBar({
  initialOutputTypes = [],
  initialTagIds = [],
  initialQuery,
  availableTags,
}: FilterBarProps) {
  const router = useRouter()
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined)

  // Local filter state — optimistic UI
  const [outputTypes, setOutputTypes] = useState<OutputType[]>(initialOutputTypes)
  const [tagIds, setTagIds] = useState<number[]>(initialTagIds)
  const [showAllTags, setShowAllTags] = useState(false)

  const activeCount = outputTypes.length + tagIds.length
  const visibleTags = showAllTags ? availableTags : availableTags.slice(0, TAG_FOLD)
  const hiddenTagCount = Math.max(0, availableTags.length - TAG_FOLD)

  // ------------------------------------------------------------------
  // URL builder
  // ------------------------------------------------------------------

  const pushUrl = useCallback(
    (nextTypes: OutputType[], nextTagIds: number[]) => {
      clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => {
        const sp = new URLSearchParams()
        if (initialQuery?.trim()) sp.set('q', initialQuery.trim())
        nextTypes.forEach((t) => sp.append('output_types', t))
        nextTagIds.forEach((id) => sp.append('tag_ids', String(id)))
        const qs = sp.toString()
        router.push(qs ? `/prompts?${qs}` : '/prompts')
      }, 300)
    },
    [router, initialQuery],
  )

  // ------------------------------------------------------------------
  // Handlers
  // ------------------------------------------------------------------

  function toggleOutputType(type: OutputType) {
    const next = outputTypes.includes(type)
      ? outputTypes.filter((t) => t !== type)
      : [...outputTypes, type]
    setOutputTypes(next)
    pushUrl(next, tagIds)
  }

  function toggleTag(id: number) {
    const next = tagIds.includes(id)
      ? tagIds.filter((i) => i !== id)
      : [...tagIds, id]
    setTagIds(next)
    pushUrl(outputTypes, next)
  }

  function clearAll() {
    clearTimeout(timerRef.current)
    setOutputTypes([])
    setTagIds([])
    const sp = new URLSearchParams()
    if (initialQuery?.trim()) sp.set('q', initialQuery.trim())
    const qs = sp.toString()
    router.push(qs ? `/prompts?${qs}` : '/prompts')
  }

  // ------------------------------------------------------------------
  // Render
  // ------------------------------------------------------------------

  return (
    <aside
      aria-label="Bộ lọc"
      className="mb-6 space-y-3 rounded-xl border bg-card p-4 shadow-sm"
    >
      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          <SlidersHorizontal className="h-4 w-4 text-primary" aria-hidden />
          Bộ lọc
          {activeCount > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-foreground">
              {activeCount}
            </span>
          )}
        </div>

        {activeCount > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" aria-hidden />
            Xoá tất cả
          </button>
        )}
      </div>

      {/* ── Output type row ────────────────────────────────────── */}
      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Loại đầu ra
        </p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Lọc theo loại đầu ra">
          {OUTPUT_TYPES.map((type) => {
            const { label, Icon, classes } = OUTPUT_TYPE_META[type]
            const active = outputTypes.includes(type)
            return (
              <button
                key={type}
                type="button"
                onClick={() => toggleOutputType(type)}
                aria-pressed={active}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
                  active
                    ? cn('border-transparent', classes)
                    : 'border-input bg-background text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                )}
              >
                <Icon className="h-3 w-3" aria-hidden />
                {label}
              </button>
            )
          })}
        </div>
      </div>

      {/* ── Tags ───────────────────────────────────────────────── */}
      {availableTags.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Tags
          </p>
          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label="Lọc theo tag"
          >
            {visibleTags.map((tag) => {
              const active = tagIds.includes(tag.id)
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleTag(tag.id)}
                  aria-pressed={active}
                  className={cn(
                    'rounded-full transition-all',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
                    active
                      ? 'ring-2 ring-primary ring-offset-1'
                      : 'opacity-70 hover:opacity-100',
                  )}
                >
                  <TagBadge tag={tag} size="sm" />
                </button>
              )
            })}

            {/* Show more / less toggle */}
            {hiddenTagCount > 0 && (
              <button
                type="button"
                onClick={() => setShowAllTags((v) => !v)}
                className="inline-flex items-center gap-0.5 rounded-full border border-dashed border-input px-2 py-0.5 text-xs text-muted-foreground hover:border-foreground hover:text-foreground"
              >
                {showAllTags ? (
                  <>
                    <ChevronUp className="h-3 w-3" aria-hidden />
                    Thu gọn
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3 w-3" aria-hidden />+{hiddenTagCount} tag
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}
    </aside>
  )
}
