'use client'

/**
 * Error boundary for /prompts.
 * Shown when getPrompts() throws (e.g. API unreachable).
 */
import { AlertTriangle, RefreshCw } from 'lucide-react'

interface PromptsErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function PromptsError({ error, reset }: PromptsErrorProps) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-6 px-4 py-20 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
        <AlertTriangle className="h-8 w-8 text-destructive" aria-hidden />
      </div>

      <div className="space-y-2">
        <h2 className="text-xl font-semibold text-foreground">
          Không thể tải danh sách prompt
        </h2>
        <p className="text-sm text-muted-foreground">
          {process.env.NODE_ENV === 'development'
            ? error.message
            : 'Máy chủ đang gặp sự cố. Vui lòng thử lại sau ít phút.'}
        </p>
      </div>

      <button
        onClick={reset}
        className="inline-flex items-center gap-2 rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <RefreshCw className="h-4 w-4" aria-hidden />
        Thử lại
      </button>
    </div>
  )
}
