/**
 * T-07 — Admin Dashboard placeholder
 *
 * Full dashboard UI will be built in Sprint 3 (T-18 → T-25).
 * This page exists now so the login redirect target is valid.
 */

import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { LogoutButton } from '@/components/admin/logout-button'

export const metadata: Metadata = {
  title: 'Dashboard',
  robots: { index: false, follow: false },
}

export default function AdminDashboardPage() {
  // We can read the access token from cookies on the server if needed
  // (used here just to show the admin is authenticated)
  const cookieStore = cookies()
  // Cookie presence used by middleware; reading here for future server-side personalisation
  cookieStore.has('access_token')

  return (
    <div className="flex min-h-screen flex-col">
      {/* Top nav */}
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b bg-background px-6 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="text-lg font-semibold tracking-tight text-foreground">
            PromptVault
          </span>
          <span className="rounded bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
            Admin
          </span>
        </div>
        <LogoutButton />
      </header>

      {/* Main */}
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8">
        <div className="max-w-lg text-center">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Dashboard
          </h1>
          <p className="mt-3 text-muted-foreground">
            Xin chào! Bạn đã đăng nhập thành công.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Giao diện quản trị đầy đủ sẽ được xây dựng trong Sprint 3 (T-18 – T-25).
          </p>

          {/* Sprint progress hint */}
          <div className="mt-8 grid grid-cols-2 gap-3 text-left sm:grid-cols-4">
            {[
              { label: 'Sprint 1', desc: 'Setup', done: true },
              { label: 'Sprint 2', desc: 'Public UI', done: false },
              { label: 'Sprint 3', desc: 'Admin UI', done: false },
              { label: 'Sprint 4', desc: 'Deploy', done: false },
            ].map((s) => (
              <div
                key={s.label}
                className={`rounded-lg border p-3 ${
                  s.done
                    ? 'border-green-200 bg-green-50'
                    : 'border-border bg-muted/50'
                }`}
              >
                <p className={`text-xs font-medium ${s.done ? 'text-green-700' : 'text-muted-foreground'}`}>
                  {s.done ? '✅' : '⏳'} {s.label}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">{s.desc}</p>
              </div>
            ))}
          </div>

          {/* Quick API links */}
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <a
              href="http://localhost:8000/docs"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md border bg-background px-3 py-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            >
              📄 API Docs (Swagger)
            </a>
            <a
              href="/admin/login"
              className="rounded-md border bg-background px-3 py-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            >
              🔒 Login page
            </a>
          </div>
        </div>
      </main>
    </div>
  )
}
