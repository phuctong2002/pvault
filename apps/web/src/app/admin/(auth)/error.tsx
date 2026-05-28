'use client'

/**
 * T-26 — Admin error boundary.
 * Catches unhandled errors thrown from any server/client component in (auth).
 */

import { useEffect } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'

interface AdminErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function AdminError({ error, reset }: AdminErrorProps) {
  useEffect(() => {
    // Log to console in dev; replace with your error-tracking service in prod
    console.error('[Admin Error Boundary]', error)
  }, [error])

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-5 px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
        <AlertTriangle className="h-8 w-8 text-destructive" aria-hidden />
      </div>

      <div>
        <h2 className="text-xl font-semibold text-foreground">Đã xảy ra lỗi</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {error.message || 'Có lỗi không mong muốn xảy ra. Vui lòng thử lại.'}
        </p>
        {error.digest && (
          <p className="mt-1 font-mono text-xs text-muted-foreground/60">digest: {error.digest}</p>
        )}
      </div>

      <button
        type="button"
        onClick={reset}
        className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
      >
        <RefreshCw className="h-4 w-4" aria-hidden />
        Thử lại
      </button>
    </div>
  )
}
