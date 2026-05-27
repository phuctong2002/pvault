import Link from 'next/link'
import { Layers } from 'lucide-react'

// ---------------------------------------------------------------------------
// Footer — Server Component, fully static
// ---------------------------------------------------------------------------

const LINKS = [
  { href: '/prompts', label: 'Khám phá', external: false },
  {
    href: 'http://localhost:8000/docs',
    label: 'API Docs',
    external: true,
  },
]

export function Footer() {
  return (
    <footer className="border-t bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {/* Top row */}
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
          {/* Brand */}
          <div className="flex flex-col items-center gap-1 sm:items-start">
            <Link href="/" className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-primary" />
              <span className="text-sm font-bold text-foreground">PromptVault</span>
            </Link>
            <p className="text-xs text-muted-foreground">
              Thư viện AI Prompt chất lượng cao
            </p>
          </div>

          {/* Nav links */}
          <nav
            className="flex flex-wrap justify-center gap-x-6 gap-y-2"
            aria-label="Liên kết trang"
          >
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                target={link.external ? '_blank' : undefined}
                rel={link.external ? 'noopener noreferrer' : undefined}
                className="text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                {link.label}
                {link.external && (
                  <span className="ml-0.5 opacity-60" aria-hidden>
                    ↗
                  </span>
                )}
              </Link>
            ))}
          </nav>
        </div>

        {/* Bottom: copyright */}
        <div className="mt-6 border-t pt-4 text-center">
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} PromptVault. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}
