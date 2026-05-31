'use client'

/**
 * T-23 — Tag manager: create, inline-edit name/color, delete with confirm.
 */

import { useState, useTransition } from 'react'
import { toast } from 'sonner'

import { Ti } from '@/lib/icons'
import { adminCreateTag, adminDeleteTag, adminUpdateTag } from '@/lib/api/admin'
import type { TagResponse } from '@/types/api'

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface TagManagerClientProps {
  initialTags: TagResponse[]
}

export function TagManagerClient({ initialTags }: TagManagerClientProps) {
  const [tags, setTags] = useState(initialTags)
  const [isPending, startTransition] = useTransition()

  // ── Create ────────────────────────────────────────────────────
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState('#6366f1')

  function handleCreate() {
    const name = newName.trim()
    if (!name) {
      toast.error('Tên tag không được để trống.')
      return
    }

    startTransition(async () => {
      try {
        const tag = await adminCreateTag({ name, color: newColor })
        setTags((prev) => [...prev, tag].sort((a, b) => a.name.localeCompare(b.name)))
        setNewName('')
        toast.success(`Tag "${tag.name}" đã được tạo.`)
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Tạo tag thất bại.'
        toast.error(msg)
      }
    })
  }

  // ── Edit ──────────────────────────────────────────────────────
  const [editId, setEditId] = useState<number | null>(null)
  const [editName, setEditName] = useState('')
  const [editColor, setEditColor] = useState('')

  function startEdit(tag: TagResponse) {
    setEditId(tag.id)
    setEditName(tag.name)
    setEditColor(tag.color ?? '#6366f1')
  }

  function cancelEdit() {
    setEditId(null)
  }

  function handleSaveEdit(id: number) {
    const name = editName.trim()
    if (!name) {
      toast.error('Tên tag không được để trống.')
      return
    }

    startTransition(async () => {
      try {
        const updated = await adminUpdateTag(id, { name, color: editColor || null })
        setTags((prev) =>
          prev.map((t) => (t.id === id ? updated : t)).sort((a, b) => a.name.localeCompare(b.name))
        )
        setEditId(null)
        toast.success('Đã cập nhật tag.')
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Cập nhật thất bại.'
        toast.error(msg)
      }
    })
  }

  // ── Delete ─────────────────────────────────────────────────────
  const [deleteId, setDeleteId] = useState<number | null>(null)

  function handleDeleteConfirm(id: number) {
    startTransition(async () => {
      try {
        await adminDeleteTag(id)
        setTags((prev) => prev.filter((t) => t.id !== id))
        toast.success('Đã xoá tag.')
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Xoá thất bại.'
        toast.error(msg)
      } finally {
        setDeleteId(null)
      }
    })
  }

  const tagToDelete = tags.find((t) => t.id === deleteId)

  return (
    <div className="space-y-6">
      {/* ── Create form ──────────────────────────────────────── */}
      <div className="rounded-xl border bg-card p-4">
        <h2 className="mb-3 text-sm font-semibold text-foreground">Tạo tag mới</h2>
        <div className="flex gap-2">
          <input
            type="color"
            value={newColor}
            onChange={(e) => setNewColor(e.target.value)}
            title="Chọn màu"
            className="h-9 w-9 cursor-pointer rounded border"
          />
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            placeholder="Tên tag…"
            className="flex-1 rounded-md border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            type="button"
            onClick={handleCreate}
            disabled={isPending}
            className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {isPending ? (
              <Ti name="loader" className="animate-spin text-base" aria-hidden />
            ) : (
              <Ti name="plus" className="text-base" aria-hidden />
            )}
            Tạo
          </button>
        </div>
      </div>

      {/* ── Tag list ─────────────────────────────────────────── */}
      <div className="overflow-hidden rounded-xl border">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Tag</th>
              <th className="px-4 py-3 text-center font-medium text-muted-foreground">Prompts</th>
              <th className="px-4 py-3 text-right font-medium text-muted-foreground">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {tags.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-10 text-center text-muted-foreground">
                  Chưa có tag nào.
                </td>
              </tr>
            )}
            {tags.map((tag) =>
              editId === tag.id ? (
                /* Inline edit row */
                <tr key={tag.id} className="bg-muted/20">
                  <td className="px-4 py-2" colSpan={2}>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={editColor}
                        onChange={(e) => setEditColor(e.target.value)}
                        className="h-8 w-8 cursor-pointer rounded border"
                      />
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveEdit(tag.id)
                          if (e.key === 'Escape') cancelEdit()
                        }}
                        autoFocus
                        className="flex-1 rounded-md border bg-background px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-ring"
                      />
                    </div>
                  </td>
                  <td className="px-4 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => handleSaveEdit(tag.id)}
                      disabled={isPending}
                      className="mr-1 rounded-md bg-primary px-3 py-1 text-xs text-primary-foreground hover:bg-primary/90"
                    >
                      Lưu
                    </button>
                    <button
                      type="button"
                      onClick={cancelEdit}
                      className="rounded-md border px-3 py-1 text-xs hover:bg-accent"
                    >
                      Huỷ
                    </button>
                  </td>
                </tr>
              ) : (
                /* Normal row */
                <tr key={tag.id} className="bg-card transition-colors hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-4 w-4 shrink-0 rounded-full border"
                        style={{ backgroundColor: tag.color ?? '#94a3b8' }}
                      />
                      <span
                        className="rounded-full border px-2 py-0.5 text-xs font-medium"
                        style={tag.color ? { borderColor: tag.color, color: tag.color } : undefined}
                      >
                        {tag.name}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center text-muted-foreground">
                    {tag.prompt_count}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(tag)}
                        className="rounded p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                        title="Chỉnh sửa"
                      >
                        <Ti name="edit" className="text-base" aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteId(tag.id)}
                        className="rounded p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        title="Xoá"
                      >
                        <Ti name="trash" className="text-base" aria-hidden />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            )}
          </tbody>
        </table>
      </div>

      {/* ── Delete confirm ───────────────────────────────────── */}
      {deleteId !== null && tagToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setDeleteId(null)}
        >
          <div
            className="w-full max-w-sm rounded-xl border bg-card p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="mb-2 text-base font-semibold text-foreground">
              Xoá tag &ldquo;{tagToDelete.name}&rdquo;?
            </h2>
            <p className="mb-5 text-sm text-muted-foreground">
              Tag này đang được dùng trong <strong>{tagToDelete.prompt_count}</strong> prompt. Xoá
              sẽ gỡ tag khỏi tất cả prompt đó.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteId(null)}
                className="rounded-md border px-4 py-2 text-sm hover:bg-accent"
              >
                Huỷ
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleDeleteConfirm(deleteId)}
                className="inline-flex items-center gap-1.5 rounded-md bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
              >
                {isPending && <Ti name="loader" className="animate-spin text-base" aria-hidden />}
                Xoá
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
