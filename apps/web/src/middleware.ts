/**
 * T-07 — Next.js Middleware: protect all /admin/* routes.
 *
 * Logic:
 *  1. Any request to /admin/* (except /admin/login) is checked for a valid
 *     `access_token` cookie.
 *  2. No token → redirect to /admin/login?callbackUrl=<original-path>
 *  3. Token present → allow through (actual JWT verification happens in the
 *     FastAPI backend on every API call; we trust the presence of the cookie
 *     here for fast edge-level redirects without importing crypto).
 *
 * Note: The /admin/login page itself is always public so the user can sign in.
 */

import { type NextRequest, NextResponse } from 'next/server'
import { ACCESS_TOKEN_COOKIE } from '@/lib/auth-cookies'

// Routes inside /admin that are always public (no auth required)
const PUBLIC_ADMIN_PATHS = ['/admin/login']

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Only run on /admin/* paths
  if (!pathname.startsWith('/admin')) {
    return NextResponse.next()
  }

  // Always allow public admin paths (login page)
  if (PUBLIC_ADMIN_PATHS.some((p) => pathname.startsWith(p))) {
    // If user is already authenticated and tries to visit /admin/login,
    // redirect them straight to the dashboard
    const token = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value
    if (token) {
      return NextResponse.redirect(new URL('/admin/dashboard', request.url))
    }
    return NextResponse.next()
  }

  // Protected route — check for access token
  const token = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value

  if (!token) {
    const loginUrl = new URL('/admin/login', request.url)
    // Preserve the original URL so we can redirect back after login
    loginUrl.searchParams.set('callbackUrl', pathname)
    return NextResponse.redirect(loginUrl)
  }

  // Token exists — let the request proceed.
  // The actual expiry / validity check is handled by FastAPI for API routes,
  // and server components will receive a 401 if the token is stale.
  return NextResponse.next()
}

export const config = {
  // Match /admin and all sub-paths; exclude Next.js internals and static assets
  matcher: ['/admin/:path*'],
}
