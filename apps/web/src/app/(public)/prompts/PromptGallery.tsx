'use client'

import { useState } from 'react'

import type { PromptListItem } from '@/types/api'
import { PromptCard } from '@/components/prompt/PromptCard'
import { PromptModal } from '@/components/prompt/PromptModal'

// ---------------------------------------------------------------------------
// PromptGallery — Client component wrapping masonry grid + modal
// ---------------------------------------------------------------------------

interface PromptGalleryProps {
  items: PromptListItem[]
}

export function PromptGallery({ items }: PromptGalleryProps) {
  const [selectedId, setSelectedId] = useState<number | null>(null)

  return (
    <>
      <div className="masonry">
        {items.map((prompt) => (
          <PromptCard key={prompt.id} prompt={prompt} onClick={() => setSelectedId(prompt.id)} />
        ))}
      </div>

      {selectedId !== null && (
        <PromptModal promptId={selectedId} onClose={() => setSelectedId(null)} />
      )}
    </>
  )
}
