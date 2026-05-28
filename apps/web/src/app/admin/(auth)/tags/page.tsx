/**
 * T-23 — Tag manager page.
 * Fetches existing tags server-side and passes them to the client component.
 */
import type { Metadata } from 'next'
import { cookies } from 'next/headers'

import { TagManagerClient } from '@/components/admin/tags/TagManagerClient'
import { API_INTERNAL_URL } from '@/lib/constants'
import type { TagResponse } from '@/types/api'

export const metadata: Metadata = {
  title: 'Quản lý Tags — Admin',
  robots: { index: false, follow: false },
}

async function fetchAdminTags(token: string): Promise<TagResponse[]> {
  const res = await fetch(`${API_INTERNAL_URL}/api/tags`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) throw new Error(`Tags fetch failed: ${res.status}`)
  return res.json()
}

export default async function AdminTagsPage() {
  const cookieStore = cookies()
  const token = cookieStore.get('access_token')?.value ?? ''

  let tags: TagResponse[] = []
  try {
    tags = await fetchAdminTags(token)
  } catch {
    // render with empty list; client can still create tags
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Tags</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Tạo, chỉnh sửa và xoá tags. Thay đổi sẽ áp dụng ngay lập tức.
        </p>
      </div>
      <TagManagerClient initialTags={tags} />
    </div>
  )
}
