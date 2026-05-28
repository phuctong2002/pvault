import type { Metadata } from 'next'

import { PromptForm } from '@/components/admin/prompts/PromptForm'
import { getTags } from '@/lib/api/tags'

export const metadata: Metadata = {
  title: 'Tạo Prompt mới — Admin',
  robots: { index: false, follow: false },
}

export default async function NewPromptPage() {
  const tags = await getTags().catch(() => [])

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Tạo Prompt mới</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Điền thông tin và lưu. Sau đó upload media trên trang chỉnh sửa.
        </p>
      </div>
      <PromptForm availableTags={tags} />
    </div>
  )
}
