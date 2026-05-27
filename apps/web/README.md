# PromptVault — Web (Next.js 14)

Frontend application built with Next.js 14 App Router, TypeScript strict, TailwindCSS, and shadcn/ui.

## Stack

- **Next.js 14** — App Router, SSR/SSG, Server Components
- **TypeScript** — strict mode + `noUncheckedIndexedAccess`
- **TailwindCSS** — utility-first CSS with CSS variables for theming
- **shadcn/ui** — accessible component library (added per-component in T-12)
- **sonner** — toast notifications
- **Prettier** — code formatting with `prettier-plugin-tailwindcss`
- **ESLint** — `next/core-web-vitals` + `next/typescript`

## Project Structure

```
src/
├── app/                    # Next.js App Router
│   ├── layout.tsx          # Root layout (font, metadata, Toaster)
│   ├── globals.css         # Tailwind base + CSS variables
│   ├── page.tsx            # Home page (Sprint 2: T-13, T-17)
│   └── (admin)/            # Admin routes — T-18 (Sprint 3)
├── components/             # Reusable UI components — T-12
│   ├── ui/                 # shadcn/ui primitives
│   └── prompts/            # Domain components (PromptCard, etc.)
└── lib/
    ├── utils.ts            # cn() helper (clsx + tailwind-merge)
    └── constants.ts        # OutputType, API_BASE_URL, etc.
```

## Development

```bash
npm install
cp .env.example .env.local
npm run dev          # http://localhost:3000
npm run type-check   # TypeScript check
npm run lint         # ESLint
npm run format       # Prettier
```

## Environment Variables

| Variable              | Description                           |
| --------------------- | ------------------------------------- |
| `NEXT_PUBLIC_API_URL` | Public API URL (browser-side fetches) |
| `API_INTERNAL_URL`    | Internal API URL (SSR/RSC fetches)    |
