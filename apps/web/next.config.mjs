import withBundleAnalyzer from '@next/bundle-analyzer'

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
            // CSP: allow scripts/styles from self; media from R2 and own domain
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline'",   // unsafe-inline needed for Next.js inline scripts
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob: https://*.r2.cloudflarestorage.com https://*.promptvault.io",
              "media-src 'self' https://*.r2.cloudflarestorage.com https://*.promptvault.io",
              "font-src 'self' https://fonts.gstatic.com",
              "connect-src 'self'",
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
