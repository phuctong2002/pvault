import { cn } from '@/lib/utils'

// ---------------------------------------------------------------------------
// Skeleton primitive
// ---------------------------------------------------------------------------

function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn('animate-pulse rounded-md bg-muted', className)}
      aria-hidden
    />
  )
}

// ---------------------------------------------------------------------------
// SkeletonCard — same proportions as PromptCard
// ---------------------------------------------------------------------------

export function SkeletonCard() {
  return (
    <div
      className="overflow-hidden rounded-xl border bg-card"
      aria-label="Đang tải…"
      aria-busy
    >
      {/* Thumbnail placeholder */}
      <Skeleton className="aspect-video rounded-none" />

      {/* Body */}
      <div className="flex flex-col gap-3 p-4">
        {/* Title — two lines */}
        <div className="space-y-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>

        {/* Excerpt — three lines */}
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-5/6" />
          <Skeleton className="h-3 w-4/6" />
        </div>

        {/* Tags */}
        <div className="flex gap-2">
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-5 w-12 rounded-full" />
          <Skeleton className="h-5 w-14 rounded-full" />
        </div>

        {/* Copy button */}
        <div className="flex justify-end">
          <Skeleton className="h-7 w-24 rounded-md" />
        </div>
      </div>
    </div>
  )
}
