import Link from 'next/link'
import { FileQuestion } from 'lucide-react'

/**
 * Shown when notFound() is called in /prompts/[id]/page.tsx
 * (prompt doesn't exist or isn't published).
 */
export default function PromptNotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-6 px-4 py-24 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
        <FileQuestion className="h-8 w-8 text-muted-foreground" aria-hidden />
      </div>

      <div className="space-y-2">
        <h1 className="text-xl font-semibold text-foreground">
          Prompt không tồn tại
        </h1>
        <p className="text-sm text-muted-foreground">
          Prompt này có thể đã bị xoá hoặc chưa được công khai.
        </p>
      </div>

      <Link
        href="/prompts"
        className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        Quay lại danh sách
      </Link>
    </div>
  )
}
