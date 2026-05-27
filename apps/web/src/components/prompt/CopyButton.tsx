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

export function CopyButton({ text, className }: CopyButtonProps) {
  const [copied, setCopied] = useState(false)

  async function handleCopy(e: React.MouseEvent) {
    // Stop card <Link> from navigating when the button is inside one
    e.preventDefault()
    e.stopPropagation()

    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      toast.success('Đã sao chép ✓', { duration: 2000 })
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback: execCommand (older browsers / non-secure contexts)
      try {
        const ta = document.createElement('textarea')
        ta.value = text
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
        setCopied(true)
        toast.success('Đã sao chép ✓', { duration: 2000 })
        setTimeout(() => setCopied(false), 2000)
      } catch {
        toast.error('Không thể sao chép. Vui lòng thử lại.')
      }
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
        copied && 'border-emerald-300 text-emerald-600 hover:text-emerald-600',
        className,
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
