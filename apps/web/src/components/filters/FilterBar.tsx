'use client'

/**
 * T-14 — Filter bar for /prompts (Pinterest-style horizontal pill tabs).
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

import { OUTPUT_TYPE_META } from '@/components/prompt/OutputTypeBadge'
import { OUTPUT_TYPES } from '@/lib/constants'
import { Ti } from '@/lib/icons'
import { cn } from '@/lib/utils'
import type { OutputType, TagResponse } from '@/types/api'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Tags shown before the "Show more" fold. */
const TAG_FOLD = 8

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

  const [outputTypes, setOutputTypes] = useState<OutputType[]>(initialOutputTypes)
  const [tagIds, setTagIds] = useState<number[]>(initialTagIds)
  const [showAllTags, setShowAllTags] = useState(false)

  const visibleTags = showAllTags ? availableTags : availableTags.slice(0, TAG_FOLD)
  const hiddenTagCount = Math.max(0, availableTags.length - TAG_FOLD)
  const hasActiveFilters = outputTypes.length > 0 || tagIds.length > 0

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
        router.push(qs ? `/?${qs}` : '/')
      }, 300)
    },
    [router, initialQuery]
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
    const next = tagIds.includes(id) ? tagIds.filter((i) => i !== id) : [...tagIds, id]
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
    router.push(qs ? `/?${qs}` : '/')
  }

  // ------------------------------------------------------------------
  // Render — horizontal scrollable pill tabs
  // ------------------------------------------------------------------

  return (
    <div
      className="custom-scrollbar flex items-center gap-2 overflow-x-auto py-3"
      role="group"
      aria-label="Bộ lọc"
    >
      {/* "All" pill */}
      <button
        type="button"
        onClick={clearAll}
        className={cn(
          'inline-flex shrink-0 items-center gap-1.5 rounded-[40px] border-[0.5px] px-[14px] py-[6px] text-xs font-medium transition-all duration-150',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c47d5a] focus-visible:ring-offset-1 focus-visible:ring-offset-[#f8f6f1]',
          !hasActiveFilters
            ? 'border-transparent bg-[#2c2a25] font-semibold text-[#f8f6f1]'
            : 'border-[rgba(0,0,0,0.08)] text-[#5a5650] hover:border-[rgba(0,0,0,0.15)]'
        )}
      >
        Tất cả
      </button>

      {/* Output type pills */}
      {OUTPUT_TYPES.map((type) => {
        const { label, color } = OUTPUT_TYPE_META[type]
        const active = outputTypes.includes(type)
        return (
          <button
            key={type}
            type="button"
            onClick={() => toggleOutputType(type)}
            aria-pressed={active}
            className={cn(
              'inline-flex shrink-0 items-center gap-1.5 rounded-[40px] border-[0.5px] px-[14px] py-[6px] text-xs font-medium transition-all duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c47d5a] focus-visible:ring-offset-1 focus-visible:ring-offset-[#f8f6f1]',
              active
                ? 'border-transparent font-semibold text-white'
                : 'border-[rgba(0,0,0,0.08)] text-[#5a5650] hover:border-[rgba(0,0,0,0.15)]'
            )}
            style={active ? { backgroundColor: color } : undefined}
          >
            {/* Color dot */}
            <span
              className="inline-block h-[6px] w-[6px] rounded-full"
              style={{ backgroundColor: color }}
              aria-hidden
            />
            {label}
          </button>
        )
      })}

      {/* Tag pills */}
      {visibleTags.map((tag) => {
        const active = tagIds.includes(tag.id)
        return (
          <button
            key={tag.id}
            type="button"
            onClick={() => toggleTag(tag.id)}
            aria-pressed={active}
            className={cn(
              'inline-flex shrink-0 items-center rounded-[40px] border-[0.5px] px-[14px] py-[6px] text-xs font-medium transition-all duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c47d5a] focus-visible:ring-offset-1 focus-visible:ring-offset-[#f8f6f1]',
              active
                ? 'border-transparent bg-[#2c2a25] font-semibold text-[#f8f6f1]'
                : 'border-[rgba(0,0,0,0.08)] text-[#5a5650] hover:border-[rgba(0,0,0,0.15)]'
            )}
          >
            {tag.name}
          </button>
        )
      })}

      {/* Show more / less toggle */}
      {hiddenTagCount > 0 && (
        <button
          type="button"
          onClick={() => setShowAllTags((v) => !v)}
          className="inline-flex shrink-0 items-center gap-0.5 rounded-[40px] border border-dashed border-[rgba(0,0,0,0.12)] px-[14px] py-[6px] text-xs text-muted-foreground transition-colors hover:border-[rgba(0,0,0,0.2)] hover:text-foreground"
        >
          {showAllTags ? (
            <>
              <Ti name="chevron-up" className="text-xs" aria-hidden />
              Thu gọn
            </>
          ) : (
            <>
              <Ti name="chevron-down" className="text-xs" aria-hidden />+{hiddenTagCount}
            </>
          )}
        </button>
      )}
    </div>
  )
}
