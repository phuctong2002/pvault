import type { OutputType } from '@/types/api'
import { OUTPUT_TYPE_META } from './OutputTypeBadge'

interface CategoryBadgeProps {
  type: OutputType
}

export function CategoryBadge({ type }: CategoryBadgeProps) {
  const meta = OUTPUT_TYPE_META[type] ?? OUTPUT_TYPE_META.image
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[9px] font-medium uppercase leading-none text-white"
      style={{ backgroundColor: meta.color }}
    >
      {meta.label}
    </span>
  )
}
