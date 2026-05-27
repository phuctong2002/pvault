/**
 * Next.js streaming loading UI for /prompts.
 * Shown automatically while the page data is being fetched on navigation.
 */
import { SkeletonCard } from '@/components/prompt/SkeletonCard'

export default function PromptsLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      {/* Header skeleton */}
      <div className="mb-6 flex items-baseline justify-between">
        <div className="h-8 w-48 animate-pulse rounded-md bg-muted" />
        <div className="h-4 w-32 animate-pulse rounded bg-muted" />
      </div>

      {/* Grid skeleton */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    </div>
  )
}
