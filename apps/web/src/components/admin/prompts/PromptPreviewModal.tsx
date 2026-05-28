'use client'

/**
 * T-24 — Preview modal: shows the prompt as it would appear on the public
 * detail page. Opens from PromptForm's "Xem trước" button.
 *
 * Two actions:
 *   "Publish ngay"      — calls onPublish() which sets status=published + submits
 *   "Tiếp tục chỉnh sửa" — closes the modal
 */

import { useEffect } from 'react'
import { X } from 'lucide-react'

import { OUTPUT_TYPE_META } from '@/components/prompt/OutputTypeBadge'
import { TagBadge } from '@/components/prompt/TagBadge'
import { cn } from '@/lib/utils'
import type { OutputType, TagResponse } from '@/types/api'
import type { UploadedFile } from '@/components/admin/media/MediaUpload'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface PreviewFormValues {
  title: string
  content: string
  output_type: OutputType
  negative_prompt?: string | null
  model_suggestion?: string | null
  temperature?: number | null
  tags: TagResponse[]
}

interface PromptPreviewModalProps {
  formValues: PreviewFormValues
  mediaFiles: UploadedFile[]
  onClose: () => void
  onPublish: () => Promise<void>
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function PromptPreviewModal({
  formValues,
  mediaFiles,
  onClose,
  onPublish,
}: PromptPreviewModalProps) {
  const { title, content, output_type, negative_prompt, model_suggestion, temperature, tags } =
    formValues

  const {
    label: typeLabel,
    Icon: TypeIcon,
    classes: typeClasses,
  } = OUTPUT_TYPE_META[output_type] ?? OUTPUT_TYPE_META.image

  // Lock body scroll
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  // Esc key to close
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Xem trước Prompt"
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4 py-10"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl rounded-2xl border bg-background shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng preview"
          className="absolute right-4 top-4 rounded-full p-1.5 text-muted-foreground hover:bg-accent"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>

        {/* Preview label */}
        <div className="flex items-center gap-2 border-b px-5 py-3">
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
            Preview
          </span>
          <span className="text-xs text-muted-foreground">Đây là giao diện người dùng sẽ thấy</span>
        </div>

        {/* Content */}
        <div className="space-y-5 p-6">
          {/* Badges + title */}
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
                  typeClasses
                )}
              >
                <TypeIcon className="h-3 w-3" aria-hidden />
                {typeLabel}
              </span>
              {tags.map((tag) => (
                <TagBadge key={tag.id} tag={tag} size="sm" />
              ))}
            </div>
            <h2 className="text-2xl font-bold text-foreground">{title || '(Chưa có tiêu đề)'}</h2>
          </div>

          {/* Media preview (first image) */}
          {mediaFiles.length > 0 && output_type !== 'text' && (
            <div className="aspect-video overflow-hidden rounded-xl border bg-muted">
              {output_type === 'video' ? (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  Video preview (hiển thị sau khi lưu)
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={mediaFiles[0]?.thumbnail_url ?? mediaFiles[0]?.url ?? ''}
                  alt={title}
                  className="h-full w-full object-cover"
                />
              )}
            </div>
          )}

          {/* Prompt content */}
          <section className="rounded-xl border bg-muted/30 p-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Prompt
            </p>
            <pre className="whitespace-pre-wrap break-words font-mono text-sm leading-relaxed text-foreground">
              {content || '(Chưa có nội dung)'}
            </pre>
          </section>

          {/* Negative prompt */}
          {negative_prompt && (
            <section className="rounded-xl border border-destructive/20 bg-destructive/5 p-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Negative Prompt
              </p>
              <pre className="whitespace-pre-wrap break-words font-mono text-sm leading-relaxed text-foreground">
                {negative_prompt}
              </pre>
            </section>
          )}

          {/* Meta */}
          {(model_suggestion || temperature != null) && (
            <div className="flex flex-wrap gap-3">
              {model_suggestion && (
                <div className="rounded-lg border bg-card px-3 py-2">
                  <p className="text-xs text-muted-foreground">Model</p>
                  <p className="text-sm font-medium">{model_suggestion}</p>
                </div>
              )}
              {temperature != null && (
                <div className="rounded-lg border bg-card px-3 py-2">
                  <p className="text-xs text-muted-foreground">Temperature</p>
                  <p className="text-sm font-medium">{temperature}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 border-t px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border px-4 py-2 text-sm hover:bg-accent"
          >
            Tiếp tục chỉnh sửa
          </button>
          <button
            type="button"
            onClick={onPublish}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Publish ngay
          </button>
        </div>
      </div>
    </div>
  )
}
