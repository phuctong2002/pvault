'use client'

/**
 * T-25 — Audit log viewer.
 * Client component: fetches on mount, allows filtering by action, pagination.
 */

import { useCallback, useEffect, useState, useTransition } from 'react'
import { Loader2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'

import { adminGetAuditLogs } from '@/lib/api/admin'
import { cn } from '@/lib/utils'
import type { AuditAction, AuditLogResponse, PaginatedResponse } from '@/types/api'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const ACTION_OPTIONS: { value: AuditAction | ''; label: string }[] = [
  { value: '', label: 'Tất cả' },
  { value: 'CREATE', label: 'CREATE' },
  { value: 'UPDATE', label: 'UPDATE' },
  { value: 'DELETE', label: 'DELETE' },
  { value: 'PUBLISH', label: 'PUBLISH' },
  { value: 'UNPUBLISH', label: 'UNPUBLISH' },
  { value: 'LOGIN', label: 'LOGIN' },
  { value: 'LOGOUT', label: 'LOGOUT' },
  { value: 'LOGIN_FAILED', label: 'LOGIN_FAILED' },
  { value: 'ACCOUNT_LOCKED', label: 'ACCOUNT_LOCKED' },
]

const ACTION_CLASSES: Record<string, string> = {
  CREATE: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  UPDATE: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  DELETE: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  PUBLISH: 'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
  UNPUBLISH: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  LOGIN: 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400',
  LOGOUT: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
  LOGIN_FAILED: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  ACCOUNT_LOCKED: 'bg-red-200 text-red-800 dark:bg-red-900/40 dark:text-red-300',
}

function formatDate(iso: string) {
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'medium',
  }).format(new Date(iso))
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

const PAGE_SIZE = 25

export default function AuditLogsPage() {
  const [data, setData] = useState<PaginatedResponse<AuditLogResponse> | null>(null)
  const [page, setPage] = useState(1)
  const [actionFilter, setActionFilter] = useState<AuditAction | ''>('')
  const [isPending, startTransition] = useTransition()

  const fetchLogs = useCallback((p: number, action: AuditAction | '') => {
    startTransition(async () => {
      try {
        const result = await adminGetAuditLogs({
          page: p,
          page_size: PAGE_SIZE,
          ...(action ? { action } : {}),
        })
        setData(result)
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Tải audit log thất bại.'
        toast.error(msg)
      }
    })
  }, [])

  // Initial load
  useEffect(() => {
    fetchLogs(1, '')
  }, [fetchLogs])

  function handleActionChange(value: AuditAction | '') {
    setActionFilter(value)
    setPage(1)
    fetchLogs(1, value)
  }

  function handlePageChange(p: number) {
    setPage(p)
    fetchLogs(p, actionFilter)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const logs = data?.items ?? []
  const totalPages = data?.total_pages ?? 1
  const total = data?.total ?? 0

  return (
    <div className="mx-auto max-w-6xl">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Audit Log</h1>
          {data && (
            <p className="mt-1 text-sm text-muted-foreground">
              {total.toLocaleString('vi-VN')} bản ghi
            </p>
          )}
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          {/* Action filter */}
          <select
            value={actionFilter}
            onChange={(e) => handleActionChange(e.target.value as AuditAction | '')}
            disabled={isPending}
            className="h-9 rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
          >
            {ACTION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {/* Refresh */}
          <button
            type="button"
            onClick={() => fetchLogs(page, actionFilter)}
            disabled={isPending}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border hover:bg-accent disabled:opacity-50"
            title="Làm mới"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <RefreshCw className="h-4 w-4" aria-hidden />
            )}
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/50">
              <tr>
                <th className="whitespace-nowrap px-4 py-3 text-left font-medium text-muted-foreground">
                  Thời gian
                </th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Action</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Resource</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                  Người dùng
                </th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">IP</th>
                <th className="px-4 py-3 text-left font-medium text-muted-foreground">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {isPending && logs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin" aria-hidden />
                  </td>
                </tr>
              )}
              {!isPending && logs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                    Không có bản ghi nào.
                  </td>
                </tr>
              )}
              {logs.map((log) => (
                <tr
                  key={log.id}
                  className={cn(
                    'bg-card transition-colors hover:bg-muted/30',
                    isPending && 'opacity-50'
                  )}
                >
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                    {formatDate(log.created_at)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        'inline-block rounded-full px-2 py-0.5 text-xs font-semibold',
                        ACTION_CLASSES[log.action] ?? 'bg-muted text-foreground'
                      )}
                    >
                      {log.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {log.resource_type ? (
                      <span>
                        {log.resource_type}
                        {log.resource_id ? ` #${log.resource_id}` : ''}
                      </span>
                    ) : (
                      <span className="text-muted-foreground/50">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {log.user_email ?? <span className="text-muted-foreground/50">anonymous</span>}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                    {log.ip_address ?? '—'}
                  </td>
                  <td className="max-w-[200px] truncate px-4 py-3 text-xs text-muted-foreground">
                    {log.detail ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Trang {page} / {totalPages}
          </span>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => handlePageChange(page - 1)}
              disabled={page <= 1 || isPending}
              className="rounded-md border px-3 py-1.5 text-xs hover:bg-accent disabled:opacity-40"
            >
              ← Trước
            </button>
            {/* Page number buttons — show at most 7 */}
            {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
              const p =
                totalPages <= 7
                  ? i + 1
                  : page <= 4
                    ? i + 1
                    : page >= totalPages - 3
                      ? totalPages - 6 + i
                      : page - 3 + i
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => handlePageChange(p)}
                  disabled={isPending}
                  className={cn(
                    'rounded-md border px-3 py-1.5 text-xs hover:bg-accent disabled:opacity-40',
                    p === page &&
                      'border-primary bg-primary text-primary-foreground hover:bg-primary/90'
                  )}
                >
                  {p}
                </button>
              )
            })}
            <button
              type="button"
              onClick={() => handlePageChange(page + 1)}
              disabled={page >= totalPages || isPending}
              className="rounded-md border px-3 py-1.5 text-xs hover:bg-accent disabled:opacity-40"
            >
              Sau →
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
