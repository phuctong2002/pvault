'use client'

import { useCallback, useEffect, useState } from 'react'
import Image from 'next/image'

import type { PromptResponse } from '@/types/api'
import { Ti } from '@/lib/icons'
import { CopyButton } from './CopyButton'
import { CategoryBadge } from './CategoryBadge'
import { MediaGalleryStrip } from './MediaGalleryStrip'
import { API_BASE_URL } from '@/lib/constants'

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface PromptModalProps {
  promptId: number
  onClose: () => void
}

export function PromptModal({ promptId, onClose }: PromptModalProps) {
  const [prompt, setPrompt] = useState<PromptResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeImageIndex, setActiveImageIndex] = useState(0)

  // Fetch full prompt detail
  useEffect(() => {
    setLoading(true)
    fetch(`${API_BASE_URL}/api/prompts/${promptId}`)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch')
        return res.json()
      })
      .then((data: PromptResponse) => {
        setPrompt(data)
        setActiveImageIndex(0)
      })
      .catch(() => setPrompt(null))
      .finally(() => setLoading(false))
  }, [promptId])

  // Lock body scroll while open
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  // Keyboard: Escape to close
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    },
    [onClose]
  )

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  const mediaImages =
    prompt?.media_files?.filter((f) => f.file_type !== 'video' && f.file_type !== 'thumbnail') ?? []

  const activeImageUrl =
    mediaImages.length > 0 && mediaImages[activeImageIndex]
      ? mediaImages[activeImageIndex].url
      : prompt?.thumbnail_url

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4"
      style={{ background: 'rgba(248,246,241,0.88)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
      role="dialog"
      aria-modal
      aria-label={prompt?.title ?? 'Prompt detail'}
    >
      {/* Container */}
      <div
        className="relative flex max-h-[90vh] w-full max-w-[580px] flex-col overflow-hidden rounded-[20px] border-[0.5px] border-[rgba(0,0,0,0.08)] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="absolute right-3 top-3 z-10 flex h-7 w-7 items-center justify-center rounded-full border-[0.5px] border-[rgba(0,0,0,0.08)] bg-[rgba(0,0,0,0.05)] text-foreground transition-colors hover:bg-[rgba(0,0,0,0.1)]"
        >
          <Ti name="x" className="text-sm" />
        </button>

        {/* Loading state */}
        {loading && (
          <div className="flex aspect-[16/9] w-full items-center justify-center bg-muted">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-[rgba(0,0,0,0.08)] border-t-[#c47d5a]" />
          </div>
        )}

        {/* Error / not found */}
        {!loading && !prompt && (
          <div className="flex flex-col items-center gap-3 p-10 text-center">
            <p className="text-sm text-muted-foreground">Không thể tải prompt.</p>
            <button
              type="button"
              onClick={onClose}
              className="rounded-[12px] border-[0.5px] border-[rgba(0,0,0,0.08)] bg-muted px-4 py-2 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              Đóng
            </button>
          </div>
        )}

        {/* Content */}
        {prompt && (
          <>
            {/* Image preview */}
            <div className="h-[240px] w-full shrink-0 overflow-hidden">
              {activeImageUrl ? (
                <Image
                  src={activeImageUrl}
                  alt={prompt.title}
                  width={580}
                  height={240}
                  className="h-full w-full object-cover"
                  unoptimized
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-muted">
                  <Ti name="photo" className="text-3xl text-muted-foreground/30" />
                </div>
              )}
            </div>

            {/* Media gallery strip */}
            {mediaImages.length > 1 && (
              <MediaGalleryStrip
                files={mediaImages}
                activeIndex={activeImageIndex}
                onSelect={setActiveImageIndex}
              />
            )}

            {/* Body */}
            <div className="flex flex-col gap-4 overflow-y-auto p-5">
              {/* Title + badge */}
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-[15px] font-semibold leading-snug text-foreground">
                  {prompt.title}
                </h2>
                {prompt.output_type && <CategoryBadge type={prompt.output_type} />}
              </div>

              {/* Prompt chain accordion (single step) */}
              <div className="space-y-2">
                {/* Step 1 */}
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2c2a25] font-mono text-[10px] font-medium text-white">
                    1
                  </span>
                  <span className="font-mono text-[11px] font-medium text-muted-foreground">
                    Prompt
                  </span>
                </div>
                <div className="custom-scrollbar max-h-[160px] overflow-y-auto rounded-[12px] border-[0.5px] border-[rgba(0,0,0,0.05)] bg-muted p-[14px]">
                  <pre className="whitespace-pre-wrap break-words font-mono text-[12.5px] leading-[1.65] text-[#5a5650]">
                    {prompt.content}
                  </pre>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex gap-2">
                <CopyButton
                  text={prompt.content}
                  className="flex-1 justify-center rounded-[12px] border-transparent bg-[#2c2a25] px-4 py-[11px] text-[13px] font-semibold text-[#f8f6f1] hover:opacity-[0.88] active:scale-[0.98]"
                />
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-[12px] border-[0.5px] border-[rgba(0,0,0,0.08)] bg-muted px-4 py-[11px] text-[13px] text-muted-foreground transition-colors hover:text-foreground"
                >
                  Đóng
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
