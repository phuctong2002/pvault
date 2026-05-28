/**
 * Admin API client — all calls carry the Authorization: Bearer token.
 * Used exclusively from client components (admin pages).
 *
 * On 401: redirects to /admin/login preserving the current path.
 */

import { API_BASE_URL } from '@/lib/constants'
import { getAccessToken } from '@/lib/auth-cookies'
import type {
  AuditAction,
  AuditLogResponse,
  OutputType,
  PaginatedResponse,
  PromptListItem,
  PromptResponse,
  PromptStatus,
  TagResponse,
} from '@/types/api'

// ---------------------------------------------------------------------------
// Error class
// ---------------------------------------------------------------------------

export class AdminApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number
  ) {
    super(message)
    this.name = 'AdminApiError'
  }
}

// ---------------------------------------------------------------------------
// Core fetch wrapper
// ---------------------------------------------------------------------------

async function adminFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getAccessToken()

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
  })

  if (res.status === 401) {
    if (typeof window !== 'undefined') {
      const cb = encodeURIComponent(window.location.pathname)
      window.location.href = `/admin/login?callbackUrl=${cb}`
    }
    throw new AdminApiError('UNAUTHORIZED', 'Phiên đăng nhập hết hạn.', 401)
  }

  if (res.status === 204 || res.headers.get('content-length') === '0') {
    return {} as T
  }

  const body = await res.json().catch(() => ({}))

  if (!res.ok) {
    const code: string = body?.detail?.code ?? 'UNKNOWN_ERROR'
    const message: string = body?.detail?.message ?? `Lỗi ${res.status}`
    throw new AdminApiError(code, message, res.status)
  }

  return body as T
}

// ---------------------------------------------------------------------------
// Prompt — Admin reads
// ---------------------------------------------------------------------------

export interface AdminPromptQuery {
  page?: number
  page_size?: number
  status?: PromptStatus
  output_types?: OutputType[]
  q?: string
}

export async function adminGetPrompts(
  params: AdminPromptQuery = {}
): Promise<PaginatedResponse<PromptListItem>> {
  const sp = new URLSearchParams()
  sp.set('page', String(params.page ?? 1))
  sp.set('page_size', String(params.page_size ?? 20))
  if (params.status) sp.set('status', params.status)
  params.output_types?.forEach((t) => sp.append('output_types', t))
  if (params.q?.trim()) sp.set('q', params.q.trim())
  return adminFetch(`/api/admin/prompts?${sp}`)
}

export async function adminGetPromptById(id: number): Promise<PromptResponse> {
  return adminFetch(`/api/admin/prompts/${id}`)
}

// ---------------------------------------------------------------------------
// Prompt — Admin writes
// ---------------------------------------------------------------------------

export interface PromptPayload {
  title: string
  content: string
  output_type: OutputType
  status: PromptStatus
  tag_ids: number[]
  model_suggestion?: string
  use_case?: string
  negative_prompt?: string
  resolution?: string
  temperature?: number
  style_reference?: string
  dimensions?: string
}

export async function adminCreatePrompt(payload: PromptPayload): Promise<PromptResponse> {
  return adminFetch('/api/admin/prompts', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function adminUpdatePrompt(
  id: number,
  payload: Partial<PromptPayload>
): Promise<PromptResponse> {
  return adminFetch(`/api/admin/prompts/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function adminDeletePrompt(id: number): Promise<void> {
  await adminFetch(`/api/admin/prompts/${id}`, { method: 'DELETE' })
}

export async function adminUpdatePromptStatus(
  id: number,
  status: PromptStatus
): Promise<PromptResponse> {
  return adminFetch(`/api/admin/prompts/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

// ---------------------------------------------------------------------------
// Tags — Admin CRUD
// ---------------------------------------------------------------------------

export async function adminGetTags(): Promise<TagResponse[]> {
  return adminFetch('/api/tags')
}

export async function adminCreateTag(payload: {
  name: string
  color?: string | null
}): Promise<TagResponse> {
  return adminFetch('/api/admin/tags', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function adminUpdateTag(
  id: number,
  payload: { name?: string; color?: string | null }
): Promise<TagResponse> {
  return adminFetch(`/api/admin/tags/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function adminDeleteTag(id: number): Promise<void> {
  await adminFetch(`/api/admin/tags/${id}`, { method: 'DELETE' })
}

// ---------------------------------------------------------------------------
// Media upload (XHR for progress — not using adminFetch)
// ---------------------------------------------------------------------------

export interface UploadProgressCallback {
  (pct: number): void
}

export async function adminUploadMedia(
  file: File,
  promptId: number,
  onProgress?: UploadProgressCallback
): Promise<{ id: number; url: string; thumbnail_url: string | null }> {
  return new Promise((resolve, reject) => {
    const token = getAccessToken()
    const form = new FormData()
    form.append('file', file)

    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${API_BASE_URL}/api/admin/upload?prompt_id=${promptId}`)
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)

    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100))
    })

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText))
        } catch {
          reject(new Error('Invalid response'))
        }
      } else {
        let msg = `Upload failed (${xhr.status})`
        try {
          const b = JSON.parse(xhr.responseText)
          msg = b?.detail?.message ?? msg
        } catch {
          /* */
        }
        reject(new AdminApiError('UPLOAD_FAILED', msg, xhr.status))
      }
    })

    xhr.addEventListener('error', () => reject(new Error('Network error during upload')))
    xhr.send(form)
  })
}

export async function adminDeleteMedia(mediaId: number): Promise<void> {
  await adminFetch(`/api/admin/media/${mediaId}`, { method: 'DELETE' })
}

// ---------------------------------------------------------------------------
// Audit log
// ---------------------------------------------------------------------------

export async function adminGetAuditLogs(params: {
  page?: number
  page_size?: number
  action?: AuditAction
}): Promise<PaginatedResponse<AuditLogResponse>> {
  const sp = new URLSearchParams()
  sp.set('page', String(params.page ?? 1))
  sp.set('page_size', String(params.page_size ?? 25))
  if (params.action) sp.set('action', params.action)
  return adminFetch(`/api/admin/audit-logs?${sp}`)
}
