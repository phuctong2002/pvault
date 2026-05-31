'use client'

/**
 * T-18 — Admin sidebar navigation.
 * Active link highlighted via usePathname.
 * Collapses to icon-only on mobile via the parent layout toggle.
 */

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { Ti } from '@/lib/icons'
import { cn } from '@/lib/utils'

// ---------------------------------------------------------------------------
// Nav config
// ---------------------------------------------------------------------------

const NAV_ITEMS = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { href: '/admin/prompts', label: 'Prompts', icon: 'file-text' },
  { href: '/admin/tags', label: 'Tags', icon: 'tag' },
  { href: '/admin/audit-logs', label: 'Audit Log', icon: 'scroll-text' },
]

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface AdminSidebarProps {
  collapsed?: boolean
}

export function AdminSidebar({ collapsed = false }: AdminSidebarProps) {
  const pathname = usePathname()

  return (
    <aside
      className={cn(
        'flex h-full flex-col border-r bg-card transition-all duration-200',
        collapsed ? 'w-14' : 'w-56'
      )}
    >
      {/* Logo */}
      <div className="flex h-14 items-center gap-2 border-b px-4">
        <Ti name="layers" className="shrink-0 text-lg text-primary" aria-hidden />
        {!collapsed && (
          <div className="flex flex-col leading-none">
            <span className="text-sm font-bold text-foreground">PromptVault</span>
            <span className="text-[10px] font-medium text-primary">Admin</span>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-0.5 p-2" aria-label="Admin navigation">
        {NAV_ITEMS.map(({ href, label, icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              title={collapsed ? label : undefined}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                active
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                collapsed && 'justify-center px-2'
              )}
            >
              <Ti name={icon} className="shrink-0 text-base" aria-hidden />
              {!collapsed && <span>{label}</span>}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      {!collapsed && (
        <div className="border-t p-3">
          <p className="text-[10px] text-muted-foreground">
            PromptVault © {new Date().getFullYear()}
          </p>
        </div>
      )}
    </aside>
  )
}
