import type { OutputType } from '@/types/api'

import { cn } from '@/lib/utils'

// ---------------------------------------------------------------------------
// Metadata per output type — category colors for the light theme
// ---------------------------------------------------------------------------

interface TypeMeta {
  label: string
  color: string
  bg: string
  light: string
}

/** Exported so filter components can reuse the same colour mapping. */
export const OUTPUT_TYPE_META: Record<OutputType, TypeMeta> = {
  image: {
    label: 'Concept Art',
    color: '#5a8fbf',
    bg: 'rgba(90, 143, 191, 0.1)',
    light: 'rgba(90, 143, 191, 0.05)',
  },
  video: {
    label: 'Video',
    color: '#d4805a',
    bg: 'rgba(212, 128, 90, 0.1)',
    light: 'rgba(212, 128, 90, 0.05)',
  },
  text: {
    label: 'Product',
    color: '#c4a24e',
    bg: 'rgba(196, 162, 78, 0.1)',
    light: 'rgba(196, 162, 78, 0.05)',
  },
  logo: {
    label: 'Architecture',
    color: '#7a8f6e',
    bg: 'rgba(122, 143, 110, 0.1)',
    light: 'rgba(122, 143, 110, 0.05)',
  },
  poster: {
    label: 'Portrait',
    color: '#b07cc3',
    bg: 'rgba(176, 124, 195, 0.1)',
    light: 'rgba(176, 124, 195, 0.05)',
  },
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface OutputTypeBadgeProps {
  type: OutputType
  className?: string
}

export function OutputTypeBadge({ type, className }: OutputTypeBadgeProps) {
  const meta = OUTPUT_TYPE_META[type] ?? OUTPUT_TYPE_META.image
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium text-white',
        className
      )}
      style={{ backgroundColor: meta.color }}
    >
      {meta.label}
    </span>
  )
}
