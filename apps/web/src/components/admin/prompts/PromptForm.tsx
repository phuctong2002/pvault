'use client'

/**
 * T-20 + T-21 — Prompt create/edit form.
 *
 * Static fields (all types): title, output_type, content, model, use_case, tags, status.
 * Dynamic fields per output_type (T-21):
 *   image / logo / poster  → negative_prompt, resolution, style_reference, dimensions
 *   text                   → temperature slider (0.0–2.0)
 *   video                  → (no extra fields)
 *
 * T-22 upload component is mounted for image / logo / poster / video.
 * T-24 preview modal is triggered by the "Preview" button.
 */

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Ti } from '@/lib/icons'
import { toast } from 'sonner'

import { adminCreatePrompt, adminUpdatePrompt, type PromptPayload } from '@/lib/api/admin'
import { cn } from '@/lib/utils'
import type { PromptResponse, TagResponse } from '@/types/api'
import { MediaUpload, type UploadedFile } from '@/components/admin/media/MediaUpload'
import { PromptPreviewModal } from '@/components/admin/prompts/PromptPreviewModal'

// ---------------------------------------------------------------------------
// Schema
// ---------------------------------------------------------------------------

const OUTPUT_TYPES = ['image', 'video', 'text', 'logo', 'poster'] as const
const STATUSES = ['draft', 'published', 'unpublished'] as const

const schema = z.object({
  title: z.string().min(1, 'Tiêu đề là bắt buộc').max(255),
  output_type: z.enum(OUTPUT_TYPES, { error: 'Chọn loại đầu ra' }),
  content: z.string().min(1, 'Nội dung prompt là bắt buộc'),
  model_suggestion: z.string().max(100).optional().or(z.literal('')),
  use_case: z.string().max(2000).optional().or(z.literal('')),
  status: z.enum(STATUSES),
  tag_ids: z.array(z.number()),
  // Dynamic fields (optional)
  negative_prompt: z.string().optional().or(z.literal('')),
  resolution: z.string().max(50).optional().or(z.literal('')),
  temperature: z.number().min(0).max(2).optional().nullable(),
  style_reference: z.string().max(255).optional().or(z.literal('')),
  dimensions: z.string().max(50).optional().or(z.literal('')),
})

type FormValues = z.infer<typeof schema>

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface PromptFormProps {
  /** Existing prompt data when editing; undefined when creating */
  prompt?: PromptResponse
  /** Available tags from API */
  availableTags: TagResponse[]
}

// ---------------------------------------------------------------------------
// Resolution presets
// ---------------------------------------------------------------------------

const RESOLUTION_PRESETS = ['1024x1024', '1920x1080', '1280x720', '768x512', '512x512', 'Custom']
const DIMENSION_PRESETS = ['1:1', '4:3', '16:9', '3:4', '9:16', 'A4', 'Custom']

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function PromptForm({ prompt, availableTags }: PromptFormProps) {
  const router = useRouter()
  const isEdit = !!prompt

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: prompt?.title ?? '',
      output_type: (prompt?.output_type as FormValues['output_type']) ?? 'image',
      content: prompt?.content ?? '',
      model_suggestion: prompt?.model_suggestion ?? '',
      use_case: prompt?.use_case ?? '',
      status: (prompt?.status as FormValues['status']) ?? 'draft',
      tag_ids: prompt?.tags.map((t) => t.id) ?? [],
      negative_prompt: prompt?.negative_prompt ?? '',
      resolution: prompt?.resolution ?? '',
      temperature: prompt?.temperature ?? null,
      style_reference: prompt?.style_reference ?? '',
      dimensions: prompt?.dimensions ?? '',
    },
  })

  const outputType = watch('output_type')
  const content = watch('content')

  const hasNegPrompt = ['image', 'logo', 'poster'].includes(outputType)
  const hasResolution = ['image', 'logo', 'poster'].includes(outputType)
  const hasTemperature = outputType === 'text'
  const hasStyle = ['logo', 'poster'].includes(outputType)
  const hasDimensions = ['logo', 'poster'].includes(outputType)
  const hasMedia = outputType !== 'text'

  // ── Upload state ─────────────────────────────────────────────
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>(() => {
    if (!prompt) return []
    return prompt.media_files
      .filter((f) => f.file_type !== 'thumbnail')
      .map((f) => ({
        id: f.id,
        url: f.url,
        thumbnail_url: f.thumbnail_url,
        name: f.original_filename ?? `media-${f.id}`,
      }))
  })

  // ── Preview modal ─────────────────────────────────────────────
  const [showPreview, setShowPreview] = useState(false)

  // ── Tag selection ─────────────────────────────────────────────
  const [tagSearch, setTagSearch] = useState('')
  const selectedTagIds = watch('tag_ids')

  function toggleTag(id: number) {
    const current = selectedTagIds
    if (current.includes(id)) {
      setValue(
        'tag_ids',
        current.filter((t) => t !== id)
      )
    } else {
      setValue('tag_ids', [...current, id])
    }
  }

  const filteredTags = availableTags.filter((t) =>
    t.name.toLowerCase().includes(tagSearch.toLowerCase())
  )

  // ── Submit ────────────────────────────────────────────────────
  async function onSubmit(values: FormValues) {
    const payload: PromptPayload = {
      title: values.title,
      output_type: values.output_type,
      content: values.content,
      status: values.status,
      tag_ids: values.tag_ids,
      model_suggestion: values.model_suggestion || undefined,
      use_case: values.use_case || undefined,
      negative_prompt: values.negative_prompt || undefined,
      resolution: values.resolution || undefined,
      temperature: hasTemperature && values.temperature != null ? values.temperature : undefined,
      style_reference: values.style_reference || undefined,
      dimensions: values.dimensions || undefined,
    }

    try {
      if (isEdit && prompt) {
        await adminUpdatePrompt(prompt.id, payload)
        toast.success('Đã cập nhật prompt.')
      } else {
        const created = await adminCreatePrompt(payload)
        toast.success('Đã tạo prompt.')
        router.push(`/admin/prompts/${created.id}/edit`)
        return
      }
      router.refresh()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi khi lưu prompt.'
      toast.error(msg)
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
        {/* ── Basic fields ───────────────────────────────────── */}
        <div className="space-y-4 rounded-xl border bg-card p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Thông tin cơ bản
          </h2>

          {/* Title */}
          <Field label="Tiêu đề *" error={errors.title?.message}>
            <input
              {...register('title')}
              placeholder="Tên prompt ngắn gọn, rõ ràng"
              className={inputCls(!!errors.title)}
            />
          </Field>

          {/* Output type */}
          <Field label="Loại đầu ra *" error={errors.output_type?.message}>
            <div className="flex flex-wrap gap-2">
              {OUTPUT_TYPES.map((t) => (
                <label key={t} className="cursor-pointer">
                  <input {...register('output_type')} type="radio" value={t} className="sr-only" />
                  <span
                    className={cn(
                      'inline-block rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors',
                      outputType === t
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-input hover:bg-accent'
                    )}
                  >
                    {t}
                  </span>
                </label>
              ))}
            </div>
          </Field>

          {/* Status */}
          <Field label="Trạng thái">
            <select {...register('status')} className={inputCls(false)}>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="unpublished">Unpublished</option>
            </select>
          </Field>
        </div>

        {/* ── Prompt content ─────────────────────────────────── */}
        <div className="space-y-4 rounded-xl border bg-card p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Nội dung Prompt
          </h2>

          <Field label="Prompt chính *" error={errors.content?.message}>
            <textarea
              {...register('content')}
              rows={8}
              placeholder="Nhập nội dung prompt chính…"
              className={cn(
                inputCls(!!errors.content),
                'resize-y font-mono text-xs leading-relaxed'
              )}
            />
            <p className="text-right text-xs text-muted-foreground">{content?.length ?? 0} ký tự</p>
          </Field>

          {/* Negative prompt (image, logo, poster) */}
          {hasNegPrompt && (
            <Field label="Negative Prompt" error={errors.negative_prompt?.message}>
              <textarea
                {...register('negative_prompt')}
                rows={3}
                placeholder="Những yếu tố không mong muốn…"
                className={cn(inputCls(false), 'resize-y font-mono text-xs leading-relaxed')}
              />
            </Field>
          )}

          {/* Temperature (text) */}
          {hasTemperature && (
            <Controller
              name="temperature"
              control={control}
              render={({ field }) => (
                <Field label={`Temperature: ${field.value ?? 1.0}`}>
                  <input
                    type="range"
                    min={0}
                    max={2}
                    step={0.1}
                    value={field.value ?? 1.0}
                    onChange={(e) => field.onChange(parseFloat(e.target.value))}
                    className="w-full accent-primary"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>0.0 (Chính xác)</span>
                    <span>2.0 (Sáng tạo)</span>
                  </div>
                </Field>
              )}
            />
          )}
        </div>

        {/* ── Type-specific fields ───────────────────────────── */}
        {(hasResolution || hasStyle || hasDimensions) && (
          <div className="space-y-4 rounded-xl border bg-card p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Thông số kỹ thuật
            </h2>

            {hasResolution && (
              <Field label="Resolution">
                <select {...register('resolution')} className={inputCls(false)}>
                  <option value="">— Không chọn —</option>
                  {RESOLUTION_PRESETS.map((r) => (
                    <option key={r} value={r === 'Custom' ? '' : r}>
                      {r}
                    </option>
                  ))}
                </select>
              </Field>
            )}

            {hasDimensions && (
              <Field label="Dimensions (tỉ lệ)">
                <select {...register('dimensions')} className={inputCls(false)}>
                  <option value="">— Không chọn —</option>
                  {DIMENSION_PRESETS.map((d) => (
                    <option key={d} value={d === 'Custom' ? '' : d}>
                      {d}
                    </option>
                  ))}
                </select>
              </Field>
            )}

            {hasStyle && (
              <Field label="Style Reference">
                <input
                  {...register('style_reference')}
                  placeholder="e.g. Flat design, Bauhaus, Art Deco…"
                  className={inputCls(false)}
                />
              </Field>
            )}
          </div>
        )}

        {/* ── Media upload (image / logo / poster / video) ─── */}
        {hasMedia && isEdit && prompt && (
          <div className="space-y-3 rounded-xl border bg-card p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Media {outputType === 'video' ? '(Video)' : '(Ảnh)'}
            </h2>
            <MediaUpload
              promptId={prompt.id}
              accept={outputType === 'video' ? 'video' : 'image'}
              value={uploadedFiles}
              onChange={setUploadedFiles}
              maxFiles={outputType === 'video' ? 1 : 5}
            />
          </div>
        )}

        {hasMedia && !isEdit && (
          <div className="rounded-xl border border-dashed bg-muted/30 p-4 text-center text-sm text-muted-foreground">
            Lưu prompt trước, sau đó upload media trên trang chỉnh sửa.
          </div>
        )}

        {/* ── Model + Use case ───────────────────────────────── */}
        <div className="space-y-4 rounded-xl border bg-card p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Gợi ý thêm
          </h2>

          <Field label="AI Model gợi ý">
            <input
              {...register('model_suggestion')}
              placeholder="e.g. Midjourney v6, DALL-E 3, GPT-4…"
              className={inputCls(false)}
            />
          </Field>

          <Field label="Use Case / Mô tả">
            <textarea
              {...register('use_case')}
              rows={3}
              placeholder="Prompt này dùng để làm gì?"
              className={cn(inputCls(false), 'resize-y')}
            />
          </Field>
        </div>

        {/* ── Tags ───────────────────────────────────────────── */}
        <div className="space-y-3 rounded-xl border bg-card p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Tags
          </h2>

          <input
            type="text"
            value={tagSearch}
            onChange={(e) => setTagSearch(e.target.value)}
            placeholder="Tìm tag…"
            className={inputCls(false)}
          />

          <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto">
            {filteredTags.length === 0 && (
              <p className="text-xs text-muted-foreground">Không tìm thấy tag.</p>
            )}
            {filteredTags.map((tag) => {
              const selected = selectedTagIds.includes(tag.id)
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleTag(tag.id)}
                  className={cn(
                    'rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
                    selected
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-input hover:bg-accent'
                  )}
                  style={
                    !selected && tag.color
                      ? { borderColor: tag.color, color: tag.color }
                      : undefined
                  }
                >
                  {tag.name}
                </button>
              )
            })}
          </div>

          {selectedTagIds.length > 0 && (
            <p className="text-xs text-muted-foreground">Đã chọn: {selectedTagIds.length} tag</p>
          )}
        </div>

        {/* ── Actions ────────────────────────────────────────── */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
          <button
            type="button"
            onClick={() => setShowPreview(true)}
            className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-accent"
          >
            Xem trước
          </button>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => router.back()}
              className="rounded-md border px-4 py-2 text-sm hover:bg-accent"
            >
              Huỷ
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {isSubmitting && <Ti name="loader" className="animate-spin text-base" aria-hidden />}
              {isEdit ? 'Lưu thay đổi' : 'Tạo Prompt'}
            </button>
          </div>
        </div>
      </form>

      {/* ── Preview modal (T-24) ─────────────────────────────── */}
      {showPreview && (
        <PromptPreviewModal
          formValues={{
            title: watch('title'),
            content: watch('content'),
            output_type: watch('output_type'),
            negative_prompt: watch('negative_prompt'),
            model_suggestion: watch('model_suggestion'),
            temperature: watch('temperature'),
            tags: availableTags.filter((t) => watch('tag_ids').includes(t.id)),
          }}
          mediaFiles={uploadedFiles}
          onClose={() => setShowPreview(false)}
          onPublish={async () => {
            setValue('status', 'published')
            setShowPreview(false)
            await handleSubmit(onSubmit)()
          }}
        />
      )}
    </>
  )
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function inputCls(hasError: boolean) {
  return cn(
    'w-full rounded-md border bg-background px-3 py-2 text-sm outline-none',
    'ring-offset-background placeholder:text-muted-foreground',
    'focus:ring-2 focus:ring-ring focus:ring-offset-1',
    hasError && 'border-destructive focus:ring-destructive'
  )
}

function Field({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-foreground">{label}</label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}
