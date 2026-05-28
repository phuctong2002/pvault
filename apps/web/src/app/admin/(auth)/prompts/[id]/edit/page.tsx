import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cookies } from 'next/headers'

import { PromptForm } from '@/components/admin/prompts/PromptForm'
import { getTags } from '@/lib/api/tags'
import { API_INTERNAL_URL } from '@/lib/constants'
import type { PromptResponse } from '@/types/api'

interface EditPromptPageProps {
  params: { id: string }
}

export async function generateMetadata({ params }: EditPromptPageProps): Promise<Metadata> {
  return {
    title: `Chỉnh sửa Prompt #${params.id} — Admin`,
    robots: { index: false, follow: false },
  }
}

export default async function EditPromptPage({ params }: EditPromptPageProps) {
  const id = Number(params.id)
  if (!Number.isFinite(id) || id <= 0) notFound()

  const cookieStore = cookies()
  const token = cookieStore.get('access_token')?.value ?? ''

  const [promptRes, tags] = await Promise.all([
    fetch(`${API_INTERNAL_URL}/api/admin/prompts/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    }),
    getTags().catch(() => []),
  ])

  if (promptRes.status === 404) notFound()
  if (!promptRes.ok) throw new Error(`Failed to load prompt: ${promptRes.status}`)

  const prompt: PromptResponse = await promptRes.json()

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Chỉnh sửa Prompt #{id}
        </h1>
        <p className="mt-1 truncate text-sm text-muted-foreground">{prompt.title}</p>
      </div>
      <PromptForm prompt={prompt} availableTags={tags} />
    </div>
  )
}
