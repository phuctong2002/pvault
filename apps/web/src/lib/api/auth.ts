/**
 * Authentication API client — T-07
 *
 * Wraps POST /api/auth/login, /refresh, /logout.
 * Access token is stored in a JS-accessible cookie (`access_token`)
 * for use by middleware and server components.
 */

import { API_BASE_URL } from '@/lib/constants'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface LoginPayload {
  email: string
  password: string
  remember_me?: boolean
}

export interface TokenResponse {
  access_token: string
  token_type: string
  expires_in: number
}

/** Shape of error detail returned by the FastAPI backend */
export interface ApiErrorDetail {
  code: string
  message: string
}

export class AuthApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number
  ) {
    super(message)
    this.name = 'AuthApiError'
  }
}

// ─── Error codes → user-friendly messages ────────────────────────────────────

const ERROR_MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: 'Email hoặc mật khẩu không đúng.',
  ACCOUNT_LOCKED:
    'Tài khoản bị khoá tạm thời do nhập sai nhiều lần. Vui lòng thử lại sau 15 phút.',
  ACCOUNT_INACTIVE: 'Tài khoản đã bị vô hiệu hoá. Vui lòng liên hệ Super Admin.',
  MISSING_REFRESH_TOKEN: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  INVALID_REFRESH_TOKEN: 'Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.',
}

function mapError(code: string, fallback: string): string {
  return ERROR_MESSAGES[code] ?? fallback
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

async function parseApiError(res: Response): Promise<AuthApiError> {
  try {
    const body = await res.json()
    const detail: ApiErrorDetail = body?.detail ?? {}
    const code = detail.code ?? 'UNKNOWN_ERROR'
    const message = mapError(code, detail.message ?? `Lỗi ${res.status}`)
    return new AuthApiError(code, message, res.status)
  } catch {
    return new AuthApiError('UNKNOWN_ERROR', `Lỗi máy chủ (${res.status})`, res.status)
  }
}

// ─── API calls ───────────────────────────────────────────────────────────────

/**
 * POST /api/auth/login
 * Returns access token; backend sets HttpOnly refresh cookie automatically.
 */
export async function loginApi(payload: LoginPayload): Promise<TokenResponse> {
  const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include', // Send/receive cookies (refresh token)
    body: JSON.stringify(payload),
  })

  if (!res.ok) {
    throw await parseApiError(res)
  }

  return res.json() as Promise<TokenResponse>
}

/**
 * POST /api/auth/logout
 * Sends current access token in Authorization header; backend blacklists it.
 */
export async function logoutApi(accessToken: string): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/api/auth/logout`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    credentials: 'include',
  })

  if (!res.ok) {
    // Logout failure is non-critical — we still clear local state
    console.warn('[auth] logout API returned', res.status)
  }
}

/**
 * POST /api/auth/refresh
 * Uses the HttpOnly cookie to get a new access token.
 */
export async function refreshApi(): Promise<TokenResponse> {
  const res = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
  })

  if (!res.ok) {
    throw await parseApiError(res)
  }

  return res.json() as Promise<TokenResponse>
}
