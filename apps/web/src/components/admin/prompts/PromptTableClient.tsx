'use client'

/**
 * T-19 — Admin prompt table with optimistic status toggle + delete confirm.
 */

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { Edit2, Eye, Loader2, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { OUTPUT_TYPE_META } from '@/components/prompt/OutputTypeBadge'
import { adminDeletePrompt, adminUpdatePromptStatus } from '@/lib/api/admin'
import { cn } from '@/lib/utils'
import type { PaginatedResponse, PromptListItem, PromptStatus } from '@/types/api'

// ---------------------------------------------------------------------------
// Status badge
// ---------------------------------------------------------------------------

const STATUS_STYLES: Record<PromptStatus, string> = {
  published: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  draft: 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400',
  unpublished: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
}
const STATUS_LABELS: Record<PromptStatus, string> = {
  published: 'Published',
  draft: 'Draft',
  unpublished: 'Unpublished',
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface PromptTableClientProps {
  initialData: PaginatedResponse<PromptListItem>
  page: number
  q?: string
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function PromptTableClient({ initialData, page, q }: PromptTableClientProps) {
  const [prompts, setPrompts] = useState(initialData.items)
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null)
  const [isPending, startTransition] = useTransition()

  // ── Toggle status ──────────────────────────────────────────────
  function handleToggleStatus(id: number, current: PromptStatus) {
    const next: PromptStatus = current === 'published' ? 'unpublished' : 'published'

    // Optimistic update
    setPrompts((prev) => prev.map((p) => (p.id === id ? { ...p, status: next } : p)))

    startTransition(async () => {
      try {
        const updated = await adminUpdatePromptStatus(id, next)
        setPrompts((prev) => prev.map((p) => (p.id === id ? { ...p, status: updated.status } : p)))
        toast.success(next === 'published' ? 'Đã publish.' : 'Đã unpublish.')
      } catch (err: unknown) {
        // Rollback
        setPrompts((prev) => prev.map((p) => (p.id === id ? { ...p, status: current } : p)))
        const msg = err instanceof Error ? err.message : 'Lỗi khi cập nhật trạng thái.'
        toast.error(msg)
      }
    })
  }

  // ── Delete ─────────────────────────────────────────────────────
  function handleDeleteConfirm(id: number) {
    startTransition(async () => {
      try {
        await adminDeletePrompt(id)
        setPrompts((prev) => prev.filter((p) => p.id !== id))
        toast.success('Đã xoá prompt.')
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Xoá thất bại.'
        toast.error(msg)
      } finally {
        setConfirmDeleteId(null)
      }
    })
  }

  // ── Pagination URL helper ──────────────────────────────────────
  function pageUrl(p: number) {
    const sp = new URLSearchParams()
    sp.set('page', String(p))
    if (q?.trim()) sp.set('q', q.trim())
    return `/admin/prompts?${sp}`
  }

  const { total, total_pages } = initialData

  return (
    <div>
      {/* Header row */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {total.toLocaleString('vi-VN')} prompt · trang {page}/{total_pages}
        </p>
        <Link
          href="/admin/prompts/new"
          className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="h-4 w-4" aria-hidden />
          Tạo mới
        </Link>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">ID</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Tiêu đề</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Loại</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                  Trạng thái
                </th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Ngày tạo</th>
                <th className="px-4 py-3 text-right font-medium text-muted-foreground">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {prompts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">
                    Không có prompt nào.
                  </td>
                </tr>
              ) : (
                prompts.map((prompt) => {
                  const {
                    label: typeLabel,
                    Icon: TypeIcon,
                    classes,
                  } = OUTPUT_TYPE_META[prompt.output_type]
                  return (
                    <tr key={prompt.id} className="bg-card transition-colors hover:bg-muted/30">
                      <td className="px-4 py-3 text-muted-foreground">#{prompt.id}</td>
                      <td className="max-w-xs px-4 py-3">
                        <p className="truncate font-medium text-foreground">{prompt.title}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {prompt.content_excerpt}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
                            classes
                          )}
                        >
                          <TypeIcon className="h-3 w-3" aria-hidden />
                          {typeLabel}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(prompt.id, prompt.status)}
                          disabled={isPending || prompt.status === 'draft'}
                          title={
                            prompt.status === 'draft'
                              ? 'Không thể toggle trạng thái draft'
                              : 'Click để toggle'
                          }
                          className={cn(
                            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium transition-opacity',
                            STATUS_STYLES[prompt.status],
                            prompt.status !== 'draft' && 'cursor-pointer hover:opacity-70',
                            isPending && 'opacity-50'
                          )}
                        >
                          {STATUS_LABELS[prompt.status]}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {new Date(prompt.created_at).toLocaleDateString('vi-VN')}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            href={`/prompts/${prompt.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Xem public"
                            className="rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                          >
                            <Eye className="h-4 w-4" aria-hidden />
                          </Link>
                          <Link
                            href={`/admin/prompts/${prompt.id}/edit`}
                            title="Chỉnh sửa"
                            className="rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                          >
                            <Edit2 className="h-4 w-4" aria-hidden />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(prompt.id)}
                            title="Xoá"
                            className="rounded p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {total_pages > 1 && (
        <div className="mt-4 flex justify-center gap-1">
          {page > 1 && (
            <Link
              href={pageUrl(page - 1)}
              className="rounded-md border px-3 py-1.5 text-sm hover:bg-accent"
            >
              ← Trước
            </Link>
          )}
          {Array.from({ length: Math.min(total_pages, 7) }, (_, i) => {
            const p = i + 1
            return (
              <Link
                key={p}
                href={pageUrl(p)}
                className={cn(
                  'rounded-md border px-3 py-1.5 text-sm',
                  p === page ? 'bg-primary text-primary-foreground' : 'hover:bg-accent'
                )}
              >
                {p}
              </Link>
            )
          })}
          {page < total_pages && (
            <Link
              href={pageUrl(page + 1)}
              className="rounded-md border px-3 py-1.5 text-sm hover:bg-accent"
            >
              Sau →
            </Link>
          )}
        </div>
      )}

      {/* Delete confirm dialog */}
      {confirmDeleteId !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setConfirmDeleteId(null)}
        >
          <div
            className="w-full max-w-sm rounded-xl border bg-card p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="mb-2 text-base font-semibold text-foreground">
              Xoá prompt #{confirmDeleteId}?
            </h2>
            <p className="mb-5 text-sm text-muted-foreground">
              Thao tác này không thể hoàn tác. Tất cả media liên quan cũng sẽ bị xoá.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="rounded-md border px-4 py-2 text-sm hover:bg-accent"
              >
                Huỷ
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleDeleteConfirm(confirmDeleteId)}
                className="inline-flex items-center gap-1.5 rounded-md bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
              >
                {isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                Xoá
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
