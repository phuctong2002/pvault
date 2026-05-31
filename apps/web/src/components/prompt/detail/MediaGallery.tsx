'use client'

/**
 * T-16 — Image/logo/poster gallery with a lightweight lightbox.
 *
 * Grid:    1 file → full-width  |  2 files → 2-col  |  3+ → 2-3 col
 * Lightbox: click to open, ← → keys / buttons to navigate, Esc to close.
 *           Body scroll is locked while open.
 */

import { useCallback, useEffect, useState } from 'react'
import Image from 'next/image'

import { Ti } from '@/lib/icons'
import { cn } from '@/lib/utils'
import type { MediaFile } from '@/types/api'

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface MediaGalleryProps {
  files: MediaFile[]
  title: string
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function MediaGallery({ files, title }: MediaGalleryProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)

  const isOpen = lightboxIndex !== null

  // Stable navigate callbacks — use functional updater so they don't capture stale index.
  const prev = useCallback(() => {
    setLightboxIndex((i) => (i !== null ? (i - 1 + files.length) % files.length : null))
  }, [files.length])

  const next = useCallback(() => {
    setLightboxIndex((i) => (i !== null ? (i + 1) % files.length : null))
  }, [files.length])

  const close = useCallback(() => setLightboxIndex(null), [])

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') close()
      if (e.key === 'ArrowLeft') prev()
      if (e.key === 'ArrowRight') next()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [isOpen, close, prev, next])

  // Lock body scroll when lightbox is open
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  if (files.length === 0) return null

  const currentFile = lightboxIndex !== null ? files[lightboxIndex] : null

  return (
    <>
      {/* ── Grid ──────────────────────────────────────────────────────── */}
      <div
        className={cn(
          'grid gap-3',
          files.length === 1 && 'grid-cols-1',
          files.length === 2 && 'grid-cols-2',
          files.length >= 3 && 'grid-cols-2 sm:grid-cols-3'
        )}
      >
        {files.map((file, index) => (
          <button
            key={file.id}
            type="button"
            onClick={() => setLightboxIndex(index)}
            aria-label={`Xem ảnh ${index + 1} — ${title}`}
            className={cn(
              'group relative overflow-hidden rounded-xl border border-[rgba(0,0,0,0.05)] bg-muted',
              files.length === 1 ? 'aspect-[16/9]' : 'aspect-video'
            )}
          >
            <Image
              src={file.url}
              alt={`${title} — ảnh ${index + 1}`}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
            {/* Hover overlay */}
            <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors duration-200 group-hover:bg-black/25">
              <Ti
                name="zoom-in"
                className="text-2xl text-white opacity-0 drop-shadow-lg transition-opacity duration-200 group-hover:opacity-100"
                aria-hidden
              />
            </div>
          </button>
        ))}
      </div>

      {/* ── Lightbox ──────────────────────────────────────────────────── */}
      {isOpen && currentFile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Lightbox — ${title}`}
          className="bg-black/92 fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={close}
        >
          {/* Close button */}
          <button
            type="button"
            onClick={close}
            aria-label="Đóng lightbox"
            className="absolute right-4 top-4 z-10 rounded-full bg-white/10 p-2.5 text-white backdrop-blur-sm transition-colors hover:bg-white/25"
          >
            <Ti name="x" className="text-lg" aria-hidden />
          </button>

          {/* Counter */}
          {files.length > 1 && (
            <span className="absolute left-4 top-4 rounded-full bg-black/50 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
              {(lightboxIndex ?? 0) + 1} / {files.length}
            </span>
          )}

          {/* Image — stopPropagation so clicking image doesn't close */}
          <div
            className="relative flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={currentFile.url}
              alt={`${title} — ảnh ${(lightboxIndex ?? 0) + 1}`}
              className="max-h-[85vh] max-w-[90vw] rounded-xl object-contain shadow-2xl"
            />
          </div>

          {/* Prev / Next buttons */}
          {files.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  prev()
                }}
                aria-label="Ảnh trước"
                className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white backdrop-blur-sm transition-colors hover:bg-white/25"
              >
                <Ti name="chevron-left" className="text-xl" aria-hidden />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  next()
                }}
                aria-label="Ảnh tiếp theo"
                className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white backdrop-blur-sm transition-colors hover:bg-white/25"
              >
                <Ti name="chevron-right" className="text-xl" aria-hidden />
              </button>

              {/* Dot indicators */}
              <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 gap-2">
                {files.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setLightboxIndex(i)
                    }}
                    aria-label={`Ảnh ${i + 1}`}
                    aria-current={i === lightboxIndex}
                    className={cn(
                      'rounded-full transition-all duration-200',
                      i === lightboxIndex
                        ? 'h-2 w-5 bg-white'
                        : 'h-2 w-2 bg-white/40 hover:bg-white/70'
                    )}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </>
  )
}
