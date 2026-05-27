/**
 * Skeleton for /prompts/[id] — shown by Next.js during server fetch.
 */
export default function PromptDetailLoading() {
  return (
    <div className="mx-auto max-w-4xl animate-pulse px-4 py-8 sm:px-6 lg:py-10">
      {/* Breadcrumb */}
      <div className="mb-6 flex items-center gap-2">
        <div className="h-4 w-16 rounded bg-muted" />
        <div className="h-3 w-3 rounded bg-muted" />
        <div className="h-4 w-16 rounded bg-muted" />
        <div className="h-3 w-3 rounded bg-muted" />
        <div className="h-4 w-40 rounded bg-muted" />
      </div>

      {/* Badges */}
      <div className="mb-3 flex gap-2">
        <div className="h-5 w-16 rounded-full bg-muted" />
        <div className="h-5 w-12 rounded-full bg-muted" />
      </div>

      {/* Title */}
      <div className="mb-4 space-y-2">
        <div className="h-9 w-3/4 rounded bg-muted" />
        <div className="h-9 w-1/2 rounded bg-muted" />
      </div>

      {/* Date */}
      <div className="mb-8 h-4 w-36 rounded bg-muted" />

      {/* Image placeholder */}
      <div className="mb-8 aspect-video w-full rounded-xl bg-muted" />

      {/* Prompt box */}
      <div className="mb-5 rounded-xl border bg-muted/30 p-5">
        <div className="mb-3 h-3 w-16 rounded bg-muted" />
        <div className="space-y-2">
          <div className="h-4 w-full rounded bg-muted" />
          <div className="h-4 w-5/6 rounded bg-muted" />
          <div className="h-4 w-4/6 rounded bg-muted" />
          <div className="h-4 w-full rounded bg-muted" />
          <div className="h-4 w-3/4 rounded bg-muted" />
        </div>
      </div>

      {/* Meta grid */}
      <div className="mb-10 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-lg border bg-card p-3.5">
            <div className="mb-1 h-3 w-16 rounded bg-muted" />
            <div className="h-4 w-24 rounded bg-muted" />
          </div>
        ))}
      </div>

      {/* Related */}
      <div className="mb-5 h-6 w-40 rounded bg-muted" />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-xl border bg-card">
            <div className="aspect-video bg-muted" />
            <div className="space-y-2 p-4">
              <div className="h-4 w-3/4 rounded bg-muted" />
              <div className="h-3 w-full rounded bg-muted" />
              <div className="h-3 w-5/6 rounded bg-muted" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
