import Image from 'next/image'

import { cn } from '@/lib/utils'
import type { MediaFile } from '@/types/api'

interface MediaGalleryStripProps {
  files: MediaFile[]
  activeIndex: number
  onSelect: (index: number) => void
}

export function MediaGalleryStrip({ files, activeIndex, onSelect }: MediaGalleryStripProps) {
  if (files.length <= 1) return null

  return (
    <div className="custom-scrollbar flex gap-2 overflow-x-auto px-5 py-3">
      {files.map((file, index) => (
        <button
          key={file.id}
          type="button"
          onClick={() => onSelect(index)}
          aria-label={`Xem ảnh ${index + 1}`}
          aria-current={index === activeIndex}
          className={cn(
            'relative h-14 w-14 shrink-0 overflow-hidden rounded-[8px] border-2 transition-all duration-150',
            index === activeIndex
              ? 'border-[#c47d5a] opacity-100'
              : 'border-transparent opacity-60 hover:opacity-80'
          )}
        >
          <Image
            src={file.url}
            alt={`Ảnh ${index + 1}`}
            fill
            sizes="56px"
            className="object-cover"
            unoptimized
          />
        </button>
      ))}
    </div>
  )
}
