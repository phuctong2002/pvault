'use client'

/**
 * T-22 — Media upload component with drag-and-drop, progress bar, and previews.
 *
 * Props:
 *   promptId     — required to associate uploads with the prompt
 *   value        — currently uploaded files (from form state)
 *   onChange     — called with the updated file list
 *   accept       — 'image' | 'video'
 *   maxFiles     — defaults to 5 for images, 1 for videos
 */

import { useCallback, useRef, useState } from 'react'
import Image from 'next/image'
import { toast } from 'sonner'

import { Ti } from '@/lib/icons'
import { adminUploadMedia } from '@/lib/api/admin'
import { cn } from '@/lib/utils'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface UploadedFile {
  id: number
  url: string
  thumbnail_url: string | null
  name: string
}

interface MediaUploadProps {
  promptId: number
  value: UploadedFile[]
  onChange: (files: UploadedFile[]) => void
  accept?: 'image' | 'video'
  maxFiles?: number
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const VIDEO_MIMES = ['video/mp4', 'video/webm', 'video/quicktime']
const IMAGE_MAX_MB = 10
const VIDEO_MAX_MB = 500

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function MediaUpload({
  promptId,
  value,
  onChange,
  accept = 'image',
  maxFiles,
}: MediaUploadProps) {
  const limit = maxFiles ?? (accept === 'video' ? 1 : 5)
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState<{ name: string; pct: number }[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

  const allowedMimes = accept === 'image' ? IMAGE_MIMES : VIDEO_MIMES
  const maxMB = accept === 'image' ? IMAGE_MAX_MB : VIDEO_MAX_MB

  // ── Validation ────────────────────────────────────────────────
  function validate(file: File): string | null {
    if (!allowedMimes.includes(file.type)) {
      return `"${file.name}" không đúng định dạng (chấp nhận: ${allowedMimes.join(', ')})`
    }
    if (file.size > maxMB * 1024 * 1024) {
      return `"${file.name}" vượt quá ${maxMB} MB`
    }
    return null
  }

  // ── Upload ────────────────────────────────────────────────────
  async function uploadFile(file: File) {
    const err = validate(file)
    if (err) {
      toast.error(err)
      return
    }

    if (value.length + uploading.length >= limit) {
      toast.error(`Tối đa ${limit} file.`)
      return
    }

    const entry = { name: file.name, pct: 0 }
    setUploading((prev) => [...prev, entry])

    try {
      const result = await adminUploadMedia(file, promptId, (pct) => {
        setUploading((prev) => prev.map((u) => (u.name === file.name ? { ...u, pct } : u)))
      })

      onChange([
        ...value,
        {
          id: result.id,
          url: result.url,
          thumbnail_url: result.thumbnail_url,
          name: file.name,
        },
      ])
      toast.success(`"${file.name}" đã upload thành công.`)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Upload thất bại.'
      toast.error(msg)
    } finally {
      setUploading((prev) => prev.filter((u) => u.name !== file.name))
    }
  }

  // ── Drag handlers ─────────────────────────────────────────────
  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setDragging(false)
      Array.from(e.dataTransfer.files).forEach(uploadFile)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [value, uploading]
  )

  function handleInput(e: React.ChangeEvent<HTMLInputElement>) {
    Array.from(e.target.files ?? []).forEach(uploadFile)
    e.target.value = ''
  }

  function removeFile(id: number) {
    onChange(value.filter((f) => f.id !== id))
  }

  const canAddMore = value.length + uploading.length < limit

  return (
    <div className="space-y-3">
      {/* Drop zone */}
      {canAddMore && (
        <div
          role="button"
          tabIndex={0}
          aria-label={`Tải lên ${accept === 'image' ? 'ảnh' : 'video'}`}
          onDrop={handleDrop}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
          className={cn(
            'flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed p-8 text-center transition-colors',
            dragging
              ? 'border-primary bg-primary/5'
              : 'border-input hover:border-primary/50 hover:bg-muted/50'
          )}
        >
          <Ti name="upload" className="text-2xl text-muted-foreground" aria-hidden />
          <p className="text-sm font-medium text-foreground">Kéo thả hoặc click để chọn file</p>
          <p className="text-xs text-muted-foreground">
            {accept === 'image'
              ? `JPG, PNG, WebP — tối đa ${IMAGE_MAX_MB}MB`
              : `MP4, WebM — tối đa ${VIDEO_MAX_MB}MB`}{' '}
            &middot; Tối đa {limit} file
          </p>
          <input
            ref={inputRef}
            type="file"
            accept={allowedMimes.join(',')}
            multiple={limit > 1}
            onChange={handleInput}
            className="sr-only"
            aria-hidden
          />
        </div>
      )}

      {/* Upload progress */}
      {uploading.map((u) => (
        <div key={u.name} className="flex items-center gap-3 rounded-lg border bg-muted/30 p-3">
          <Ti name="loader" className="shrink-0 animate-spin text-base text-primary" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium">{u.name}</p>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-primary transition-all duration-150"
                style={{ width: `${u.pct}%` }}
              />
            </div>
          </div>
          <span className="text-xs text-muted-foreground">{u.pct}%</span>
        </div>
      ))}

      {/* Previews */}
      {value.length > 0 && (
        <div
          className={cn(
            'grid gap-3',
            accept === 'image' ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-1'
          )}
        >
          {value.map((file) => (
            <div
              key={file.id}
              className="group relative aspect-video overflow-hidden rounded-lg border bg-muted"
            >
              {accept === 'image' ? (
                <Image
                  src={file.thumbnail_url ?? file.url}
                  alt={file.name}
                  fill
                  sizes="200px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center gap-2 text-muted-foreground">
                  <Ti name="video" className="text-xl" aria-hidden />
                  <span className="max-w-[120px] truncate text-xs">{file.name}</span>
                </div>
              )}

              {/* Remove button */}
              <button
                type="button"
                onClick={() => removeFile(file.id)}
                aria-label={`Xoá ${file.name}`}
                className="absolute right-1.5 top-1.5 rounded-full bg-black/60 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100"
              >
                <Ti name="trash" className="text-sm" aria-hidden />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
