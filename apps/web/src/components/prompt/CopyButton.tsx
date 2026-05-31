'use client'

import { useState } from 'react'
import { toast } from 'sonner'

import { Ti } from '@/lib/icons'
import { cn } from '@/lib/utils'

interface CopyButtonProps {
  /** Text that will be written to the clipboard. */
  text: string
  className?: string
  /** Visual variant: 'default' (text+icon button) or 'circular' (icon-only round) */
  variant?: 'default' | 'circular'
}

/**
 * Copies `text` to the clipboard on click.
 *
 * Strategy (in order):
 *  1. navigator.clipboard.writeText  — modern async Clipboard API
 *  2. textarea + execCommand('copy') — legacy fallback
 */
export function CopyButton({ text, className, variant = 'default' }: CopyButtonProps) {
  const [copied, setCopied] = useState(false)

  async function handleCopy(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()

    setCopied(true)
    setTimeout(() => setCopied(false), 2000)

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text)
        toast.success('Đã sao chép', { duration: 2000 })
        return
      } catch (err) {
        console.warn('[CopyButton] navigator.clipboard failed, trying execCommand fallback:', err)
      }
    }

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
        toast.success('Đã sao chép', { duration: 2000 })
      } else {
        toast.error('Không thể sao chép — hãy chọn và sao chép thủ công.')
      }
    } catch (err) {
      console.error('[CopyButton] execCommand fallback failed:', err)
      toast.error('Không thể sao chép — hãy chọn và sao chép thủ công.')
    }
  }

  if (variant === 'circular') {
    return (
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? 'Đã sao chép' : 'Sao chép prompt'}
        className={cn(
          'flex h-[30px] w-[30px] items-center justify-center rounded-full',
          'border-[0.5px] border-[rgba(255,255,255,0.15)] bg-[#2c2a25]',
          'text-white transition-all duration-200',
          'hover:bg-[#3d3a35]',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c47d5a]',
          copied && 'border-transparent bg-[#c47d5a]',
          className
        )}
      >
        <Ti name={copied ? 'check' : 'copy'} className="text-[13px]" aria-hidden />
      </button>
    )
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
        copied && 'bg-[#c47d5a]/10 text-[#c47d5a]',
        className
      )}
    >
      {copied ? (
        <>
          <Ti name="check" className="text-sm" aria-hidden />
          Đã sao chép
        </>
      ) : (
        <>
          <Ti name="copy" className="text-sm" aria-hidden />
          Sao chép
        </>
      )}
    </button>
  )
}
