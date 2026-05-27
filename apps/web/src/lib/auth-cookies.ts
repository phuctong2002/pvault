/**
 * Thin helpers for reading/writing the access_token cookie.
 *
 * The access token is stored as a regular (non-HttpOnly) cookie so that
 * Next.js middleware can read it server-side for route protection.
 *
 * The refresh token is HttpOnly and is managed exclusively by the FastAPI
 * backend — we never touch it from JS.
 */

export const ACCESS_TOKEN_COOKIE = 'access_token'

/** Write access token to cookie (expires in `expiresIn` seconds) */
export function setAccessToken(token: string, expiresIn: number): void {
  if (typeof document === 'undefined') return
  const maxAge = expiresIn
  document.cookie = `${ACCESS_TOKEN_COOKIE}=${token}; path=/; max-age=${maxAge}; SameSite=Lax`
}

/** Remove access token cookie */
export function clearAccessToken(): void {
  if (typeof document === 'undefined') return
  document.cookie = `${ACCESS_TOKEN_COOKIE}=; path=/; max-age=0; SameSite=Lax`
}

/** Read access token from document.cookie (client-side only) */
export function getAccessToken(): string | null {
  if (typeof document === 'undefined') return null
  const match = document.cookie
    .split(';')
    .find((c) => c.trim().startsWith(`${ACCESS_TOKEN_COOKIE}=`))
  return match ? (match.trim().split('=')[1] ?? null) : null
}
