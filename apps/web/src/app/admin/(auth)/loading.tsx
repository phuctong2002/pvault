/**
 * T-26 — Admin loading skeleton.
 * Shown by Next.js while any page inside (auth) is loading.
 */

export default function AdminLoading() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse space-y-6">
      {/* Page title skeleton */}
      <div className="space-y-2">
        <div className="h-8 w-48 rounded-lg bg-muted" />
        <div className="h-4 w-72 rounded bg-muted" />
      </div>

      {/* Card / table skeleton */}
      <div className="overflow-hidden rounded-xl border">
        {/* Header row */}
        <div className="flex gap-4 border-b bg-muted/50 px-4 py-3">
          <div className="h-4 w-32 rounded bg-muted" />
          <div className="h-4 w-20 rounded bg-muted" />
          <div className="ml-auto h-4 w-16 rounded bg-muted" />
        </div>

        {/* Data rows */}
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            // eslint-disable-next-line react/no-array-index-key
            key={i}
            className="flex items-center gap-4 border-b px-4 py-4 last:border-0"
          >
            <div className="h-5 w-5 shrink-0 rounded-full bg-muted" />
            <div className="h-4 flex-1 rounded bg-muted" />
            <div className="h-4 w-20 rounded bg-muted" />
            <div className="h-4 w-16 rounded bg-muted" />
            <div className="flex gap-1">
              <div className="h-7 w-7 rounded bg-muted" />
              <div className="h-7 w-7 rounded bg-muted" />
            </div>
          </div>
        ))}
      </div>

      {/* Pagination skeleton */}
      <div className="flex items-center justify-between">
        <div className="h-4 w-24 rounded bg-muted" />
        <div className="flex gap-1">
          {Array.from({ length: 5 }).map((_, i) => (
            // eslint-disable-next-line react/no-array-index-key
            <div key={i} className="h-8 w-9 rounded-md bg-muted" />
          ))}
        </div>
      </div>
    </div>
  )
}
