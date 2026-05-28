/**
 * API response types — mirrors the FastAPI Pydantic schemas.
 * Used by all data-fetching functions and components.
 */

export type OutputType = 'image' | 'video' | 'text' | 'logo' | 'poster'
export type PromptStatus = 'draft' | 'published' | 'unpublished'
export type MediaFileType = 'image' | 'video' | 'thumbnail' | 'logo' | 'poster'

// ---------------------------------------------------------------------------
// Tag
// ---------------------------------------------------------------------------

export interface TagResponse {
  id: number
  name: string
  color: string | null // hex e.g. "#FF5733" or null
  prompt_count: number
  created_at: string // ISO-8601
}

// ---------------------------------------------------------------------------
// Media
// ---------------------------------------------------------------------------

export interface MediaFile {
  id: number
  prompt_id: number
  file_type: MediaFileType
  url: string
  thumbnail_url: string | null
  size_bytes: number
  original_filename: string | null
  mime_type: string | null
  created_at: string
}

// ---------------------------------------------------------------------------
// Prompt (list vs detail)
// ---------------------------------------------------------------------------

/** Shape returned by GET /api/prompts (paginated list). */
export interface PromptListItem {
  id: number
  title: string
  content_excerpt: string // first 120 chars + "…"
  output_type: OutputType
  status: PromptStatus
  thumbnail_url: string | null
  tags: TagResponse[]
  created_at: string
  updated_at: string
}

/** Shape returned by GET /api/prompts/{id}. */
export interface PromptResponse extends PromptListItem {
  content: string
  model_suggestion: string | null
  use_case: string | null
  negative_prompt: string | null
  resolution: string | null
  temperature: number | null
  style_reference: string | null
  dimensions: string | null
  media_files: MediaFile[]
}

// ---------------------------------------------------------------------------
// Pagination
// ---------------------------------------------------------------------------

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

// ---------------------------------------------------------------------------
// Audit Log (admin, T-25)
// ---------------------------------------------------------------------------

export type AuditAction =
  | 'CREATE'
  | 'UPDATE'
  | 'DELETE'
  | 'PUBLISH'
  | 'UNPUBLISH'
  | 'LOGIN'
  | 'LOGOUT'
  | 'LOGIN_FAILED'
  | 'ACCOUNT_LOCKED'

export interface AuditLogResponse {
  id: number
  user_id: number | null
  user_email: string | null
  action: AuditAction
  resource_type: string | null
  resource_id: string | null
  ip_address: string | null
  detail: string | null
  created_at: string
}
