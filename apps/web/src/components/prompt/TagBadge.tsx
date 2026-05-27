import type { CSSProperties } from 'react'
import type { TagResponse } from '@/types/api'
import { cn } from '@/lib/utils'

// ---------------------------------------------------------------------------
// Contrast helper — returns '#1a1a1a' or '#ffffff' based on hex luminance
// ---------------------------------------------------------------------------

function contrastColor(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  // Perceived luminance (WCAG formula)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance > 0.55 ? '#1a1a1a' : '#ffffff'
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface TagBadgeProps {
  tag: TagResponse
  /** 'sm' (default) = xs text / 'md' = sm text — used in detail page */
  size?: 'sm' | 'md'
  className?: string
}

export function TagBadge({ tag, size = 'sm', className }: TagBadgeProps) {
  const style: CSSProperties | undefined = tag.color
    ? { backgroundColor: tag.color, color: contrastColor(tag.color) }
    : undefined

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full font-medium leading-none',
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm',
        !tag.color && 'bg-secondary text-secondary-foreground',
        className,
      )}
      style={style}
    >
      {tag.name}
    </span>
  )
}
