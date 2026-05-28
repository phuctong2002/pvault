# PromptVault — Web (Next.js 14)

Frontend application built with Next.js 14 App Router, TypeScript strict, TailwindCSS, and shadcn/ui.

## Stack

- **Next.js 14** — App Router, SSR/SSG, Server Components
- **TypeScript** — strict mode + `noUncheckedIndexedAccess`
- **TailwindCSS** — utility-first CSS with CSS variables for theming
- **shadcn/ui** — accessible component library (added per-component in T-12)
- **sonner** — toast notifications
- **React Hook Form + Zod** — admin form validation (T-20/T-21)
- **Playwright** — E2E test suite (T-33)
- **@next/bundle-analyzer** — bundle size analysis (T-32)
- **Prettier** — code formatting with `prettier-plugin-tailwindcss`
- **ESLint** — `next/core-web-vitals` + `next/typescript`

## Project Structure

```
apps/web/
├── playwright.config.ts              # E2E test config (T-33)
├── next.config.mjs                   # Security headers, CSP, bundle analyzer (T-31/T-32)
├── e2e/                              # Playwright test suites (T-33)
│   ├── public.spec.ts                # Homepage, search, filter, detail page
│   ├── admin.spec.ts                 # Create prompt, tags, audit log
│   └── auth.spec.ts                  # Login/logout, redirect guard
└── src/
    ├── app/
    │   ├── layout.tsx                # Root layout (font, metadata, Toaster)
    │   ├── globals.css               # Tailwind base + CSS variables
    │   ├── sitemap.ts                # Dynamic /sitemap.xml — all published prompts (T-30)
    │   ├── robots.ts                 # /robots.txt — allow public, block /admin (T-30)
    │   ├── (public)/                 # Public routes — Header + Footer layout
    │   │   ├── page.tsx              # Homepage — hero, featured prompts (T-17)
    │   │   ├── prompts/
    │   │   │   ├── page.tsx          # Prompt list — SSR, filter, pagination (T-13/T-14)
    │   │   │   └── [id]/page.tsx     # Prompt detail — JSON-LD, OG, lightbox (T-16/T-30)
    │   └── admin/
    │       ├── login/page.tsx        # Admin login (T-07)
    │       └── (auth)/               # Authenticated admin routes — sidebar layout
    │           ├── layout.tsx        # Collapsible sidebar + top bar (T-18)
    │           ├── loading.tsx       # Loading skeleton (T-26)
    │           ├── error.tsx         # Error boundary (T-26)
    │           ├── dashboard/        # Quick-link cards (T-18)
    │           ├── prompts/          # List + create + edit (T-19/T-20/T-21)
    │           ├── tags/             # Tag manager (T-23)
    │           └── audit-logs/       # Audit log viewer (T-25)
    ├── components/
    │   ├── ui/                       # shadcn/ui primitives
    │   ├── layout/                   # Header, Footer, SearchInput (T-12/T-15)
    │   ├── filters/                  # FilterBar (T-14)
    │   ├── prompt/                   # PromptCard, TagBadge, OutputTypeBadge, MediaGallery
    │   └── admin/
    │       ├── AdminSidebar.tsx      # Collapsible nav (T-18)
    │       ├── media/MediaUpload.tsx # XHR drag-and-drop upload (T-22)
    │       ├── prompts/              # PromptTableClient, PromptForm, PromptPreviewModal
    │       └── tags/                 # TagManagerClient (T-23)
    └── lib/
        ├── api/
        │   ├── admin.ts              # Admin API client (JWT, all CRUD)
        │   ├── prompts.ts            # Public prompts API
        │   └── tags.ts               # Public tags API
        ├── auth-cookies.ts           # getAccessToken() browser helper
        ├── utils.ts                  # cn() helper (clsx + tailwind-merge)
        └── constants.ts              # OutputType, API_BASE_URL, etc.
```

## Development

```bash
npm install
cp .env.example .env.local
npm run dev          # http://localhost:3000
npm run type-check   # TypeScript check
npm run lint         # ESLint
npm run format       # Prettier
npm run analyze      # Bundle size analysis (ANALYZE=true)
npm run e2e          # Playwright E2E tests (requires running server)
npm run e2e:ui       # Playwright interactive UI mode
```

## Environment Variables

| Variable               | Description                                 |
| ---------------------- | ------------------------------------------- |
| `NEXT_PUBLIC_API_URL`  | Public API URL (browser-side fetches)       |
| `API_INTERNAL_URL`     | Internal API URL (SSR/RSC fetches)          |
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL for sitemap/OG tags      |
| `PLAYWRIGHT_BASE_URL`  | E2E test base URL (default: localhost:3000) |
| `E2E_ADMIN_EMAIL`      | Admin email for E2E auth tests              |
| `E2E_ADMIN_PASSWORD`   | Admin password for E2E auth tests           |
