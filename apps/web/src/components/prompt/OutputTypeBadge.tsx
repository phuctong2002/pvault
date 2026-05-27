import type { OutputType } from '@/types/api'
import { FileText, ImageIcon, LayoutTemplate, Layers, Video } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

// ---------------------------------------------------------------------------
// Metadata per output type
// ---------------------------------------------------------------------------

interface TypeMeta {
  label: string
  Icon: LucideIcon
  classes: string
}

/** Exported so filter components can reuse the same icon/colour mapping. */
export const OUTPUT_TYPE_META: Record<OutputType, TypeMeta> = {
  image: {
    label: 'Image',
    Icon: ImageIcon,
    classes:
      'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  },
  video: {
    label: 'Video',
    Icon: Video,
    classes:
      'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
  },
  text: {
    label: 'Text',
    Icon: FileText,
    classes:
      'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  },
  logo: {
    label: 'Logo',
    Icon: Layers,
    classes:
      'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
  },
  poster: {
    label: 'Poster',
    Icon: LayoutTemplate,
    classes:
      'bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300',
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
  const { label, Icon, classes } = OUTPUT_TYPE_META[type] ?? OUTPUT_TYPE_META.image
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
        classes,
        className,
      )}
    >
      <Icon className="h-3 w-3" aria-hidden />
      {label}
    </span>
  )
}
