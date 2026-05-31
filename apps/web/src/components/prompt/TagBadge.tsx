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
  /** 'default' = standard badge / 'overlay' = mono 10px with terra tint / 'category' = category color bg / 'tool' = mono 10px category tint */
  variant?: 'default' | 'overlay' | 'category' | 'tool'
  /** Hex color override for category/tool variants */
  categoryColor?: string
  className?: string
}

export function TagBadge({
  tag,
  size = 'sm',
  variant = 'default',
  categoryColor,
  className,
}: TagBadgeProps) {
  const style: CSSProperties | undefined = tag.color
    ? { backgroundColor: tag.color, color: contrastColor(tag.color) }
    : undefined

  if (variant === 'overlay') {
    return (
      <span
        className={cn(
          'inline-flex items-center rounded-[8px] px-[6px] py-[2px] font-mono text-[10px] font-medium leading-none',
          'bg-[rgba(196,125,90,0.12)] text-[#c47d5a]',
          className
        )}
      >
        {tag.name}
      </span>
    )
  }

  if (variant === 'category' && categoryColor) {
    return (
      <span
        className={cn(
          'inline-flex items-center rounded-[8px] px-[6px] py-[2px] text-[9px] font-medium uppercase leading-none text-white',
          className
        )}
        style={{ backgroundColor: categoryColor }}
      >
        {tag.name}
      </span>
    )
  }

  if (variant === 'tool' && categoryColor) {
    return (
      <span
        className={cn(
          'inline-flex items-center rounded-[8px] px-[6px] py-[2px] font-mono text-[10px] font-medium leading-none',
          className
        )}
        style={{
          backgroundColor: `${categoryColor}1a`,
          color: categoryColor,
        }}
      >
        {tag.name}
      </span>
    )
  }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full font-medium leading-none',
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm',
        !tag.color && 'bg-secondary text-secondary-foreground',
        className
      )}
      style={style}
    >
      {tag.name}
    </span>
  )
}
