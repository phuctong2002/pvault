import { cn } from '@/lib/utils'

// ---------------------------------------------------------------------------
// Skeleton primitive
// ---------------------------------------------------------------------------

function Skeleton({ className }: { className?: string }) {
  return (
    <div className={cn('animate-pulse rounded-md bg-[rgba(0,0,0,0.05)]', className)} aria-hidden />
  )
}

// ---------------------------------------------------------------------------
// SkeletonCard — masonry shape with varied height
// ---------------------------------------------------------------------------

export function SkeletonCard() {
  return (
    <div
      className="masonry-item overflow-hidden rounded-[14px] bg-muted"
      aria-label="Đang tải…"
      aria-busy
    >
      {/* Thumbnail placeholder — varied aspect ratio */}
      <Skeleton className="aspect-[3/4] w-full rounded-none" />
    </div>
  )
}
