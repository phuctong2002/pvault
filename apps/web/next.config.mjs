import withBundleAnalyzer from '@next/bundle-analyzer'

const isDev = process.env.NODE_ENV === 'development'

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable React strict mode for better development warnings
  reactStrictMode: true,

  // Output standalone for Docker deployment (T-34)
  output: 'standalone',

  // Image optimization — allow R2 domain when configured
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.r2.cloudflarestorage.com',
      },
      {
        protocol: 'https',
        hostname: '**.promptvault.io',
      },
    ],
  },

  // Redirect /prompts to /
  async redirects() {
    return [
      {
        source: '/prompts',
        destination: '/',
        permanent: true,
      },
    ]
  },

  // Proxy API calls to FastAPI in development
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${process.env.API_INTERNAL_URL ?? 'http://localhost:8000'}/api/:path*`,
      },
    ]
  },

  // ── Security headers (T-31) ─────────────────────────────────────
  async headers() {
    return [
      {
        // Apply to all routes
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            // Explicitly allow clipboard-write for same origin so the
            // Copy button works. Other sensitive APIs are disabled.
            value: 'camera=(), microphone=(), geolocation=(), interest-cohort=(), clipboard-write=(self)',
          },
          {
            // HSTS — only effective on HTTPS (ignored by browsers on HTTP)
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains; preload',
          },
          {
            // CSP: allow scripts/styles from self; media from R2 and own domain.
            // In dev mode Next.js webpack uses eval() for source maps, so
            // 'unsafe-eval' is required or React hydration silently fails and
            // onClick handlers are never attached to Client Components.
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              // Next.js dev mode forces eval-source-map devtool (cannot be overridden)
              // so 'unsafe-eval' is required; production build doesn't use eval().
              isDev
                ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
                : "script-src 'self' 'unsafe-inline'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob: https://*.r2.cloudflarestorage.com https://*.promptvault.io",
              "media-src 'self' https://*.r2.cloudflarestorage.com https://*.promptvault.io",
              "font-src 'self' https://fonts.gstatic.com",
              isDev ? "connect-src 'self' ws://localhost:3000" : "connect-src 'self'",  // dev: HMR websocket
              "frame-ancestors 'none'",
            ].join('; '),
          },
        ],
      },
    ]
  },
}

// Bundle analyzer — only active when ANALYZE=true (T-32)
const analyzeConfig = withBundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
})

export default analyzeConfig(nextConfig)
