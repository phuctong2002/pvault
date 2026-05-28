import type { Metadata } from 'next'
import Link from 'next/link'
import { FileText, ScrollText, Tag } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Dashboard — Admin',
  robots: { index: false, follow: false },
}

const QUICK_LINKS = [
  {
    href: '/admin/prompts/new',
    label: 'Tạo Prompt mới',
    desc: 'Thêm prompt mới vào thư viện',
    Icon: FileText,
    color: 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400',
  },
  {
    href: '/admin/tags',
    label: 'Quản lý Tags',
    desc: 'Tạo, sửa, xoá tags',
    Icon: Tag,
    color: 'bg-purple-50 text-purple-600 dark:bg-purple-900/20 dark:text-purple-400',
  },
  {
    href: '/admin/audit-logs',
    label: 'Audit Log',
    desc: 'Xem nhật ký thao tác',
    Icon: ScrollText,
    color: 'bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400',
  },
]

export default function AdminDashboardPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">Chào mừng đến với PromptVault Admin.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {QUICK_LINKS.map(({ href, label, desc, Icon, color }) => (
          <Link
            key={href}
            href={href}
            className="group flex items-start gap-4 rounded-xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span
              className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${color}`}
            >
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-semibold text-foreground">{label}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{desc}</p>
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-8 rounded-xl border bg-card p-5">
        <h2 className="mb-3 text-sm font-semibold text-foreground">Công cụ nhanh</h2>
        <div className="flex flex-wrap gap-2">
          <a
            href={`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000'}/docs`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-md border bg-muted/50 px-3 py-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            📄 Swagger Docs
          </a>
          <Link
            href="/prompts"
            className="rounded-md border bg-muted/50 px-3 py-1.5 text-xs text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            🌐 Trang public
          </Link>
        </div>
      </div>
    </div>
  )
}
