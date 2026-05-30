'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { toast } from 'sonner'

import { cn } from '@/lib/utils'

interface CopyButtonProps {
  /** Text that will be written to the clipboard. */
  text: string
  className?: string
}

/**
 * Copies `text` to the clipboard on click.
 *
 * Strategy (in order):
 *  1. navigator.clipboard.writeText  — modern async Clipboard API
 *  2. textarea + execCommand('copy') — legacy fallback
 *
 * The button shows "Đã sao chép" immediately on click so the user gets
 * instant feedback even while the async write is in-flight.
 */
export function CopyButton({ text, className }: CopyButtonProps) {
  const [copied, setCopied] = useState(false)

  async function handleCopy(e: React.MouseEvent) {
    // Stop card <Link> from navigating when the button is inside a card
    e.preventDefault()
    e.stopPropagation()

    // Optimistic feedback — flip state before the async write
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)

    // ── Primary: async Clipboard API ────────────────────────────────
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text)
        toast.success('Đã sao chép ✓', { duration: 2000 })
        return
      } catch (err) {
        console.warn('[CopyButton] navigator.clipboard failed, trying execCommand fallback:', err)
      }
    }

    // ── Fallback: textarea + execCommand ────────────────────────────
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.setAttribute('readonly', '')
      ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0'
      document.body.appendChild(ta)
      ta.focus()
      ta.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(ta)

      if (ok) {
        toast.success('Đã sao chép ✓', { duration: 2000 })
      } else {
        toast.error('Không thể sao chép — hãy chọn và sao chép thủ công.')
      }
    } catch (err) {
      console.error('[CopyButton] execCommand fallback failed:', err)
      toast.error('Không thể sao chép — hãy chọn và sao chép thủ công.')
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? 'Đã sao chép' : 'Sao chép prompt'}
      title={copied ? 'Đã sao chép' : 'Sao chép prompt'}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium',
        'border border-input bg-background transition-colors',
        'hover:bg-accent hover:text-accent-foreground',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        'disabled:pointer-events-none disabled:opacity-50',
        copied && 'border-emerald-300 bg-emerald-50 text-emerald-600 hover:text-emerald-600',
        className
      )}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5" aria-hidden />
          Đã sao chép
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" aria-hidden />
          Sao chép
        </>
      )}
    </button>
  )
}
