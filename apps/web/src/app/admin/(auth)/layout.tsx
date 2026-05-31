'use client'

/**
 * T-18 — Admin authenticated layout.
 *
 * Provides sidebar + top-bar for all admin pages under /admin/(auth)/*.
 * The login page (/admin/login) is outside this group and uses its own layout.
 *
 * Mobile: sidebar collapses to icon-only width via a toggle button.
 */

import { useState } from 'react'
import Link from 'next/link'
import { Ti } from '@/lib/icons'

import { AdminSidebar } from '@/components/admin/AdminSidebar'
import { LogoutButton } from '@/components/admin/logout-button'

export default function AdminAuthLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden bg-muted/30">
      {/* ── Sidebar ─────────────────────────────────────────────── */}
      <AdminSidebar collapsed={collapsed} />

      {/* ── Main area ───────────────────────────────────────────── */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b bg-card px-4 shadow-sm">
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'Mở rộng sidebar' : 'Thu gọn sidebar'}
            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            {collapsed ? (
              <Ti name="menu-2" className="text-lg" aria-hidden />
            ) : (
              <Ti name="x" className="text-lg" aria-hidden />
            )}
          </button>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Xem trang chủ ↗
            </Link>
            <LogoutButton />
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  )
}
