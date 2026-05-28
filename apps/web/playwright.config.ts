/**
 * T-33 — Playwright E2E test configuration.
 *
 * Runs against the staging URL (PLAYWRIGHT_BASE_URL) or localhost:3000.
 * All 3 test suites must pass in < 3 minutes per CI requirements.
 */
import { defineConfig, devices } from '@playwright/test'

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000'

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  expect: { timeout: 5_000 },

  // Fail CI if any test.only is left in code
  forbidOnly: !!process.env.CI,

  // Retry once on CI to reduce flaky failures
  retries: process.env.CI ? 1 : 0,

  // Parallelise workers
  workers: process.env.CI ? 2 : undefined,

  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],

  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'off',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'mobile',
      use: { ...devices['Pixel 5'] },
      // Only run public tests on mobile
      testMatch: ['**/public.spec.ts'],
    },
  ],

  // Start the dev server if no external URL is provided
  ...(process.env.PLAYWRIGHT_BASE_URL
    ? {}
    : {
        webServer: {
          command: 'npm run build && npm run start',
          url: BASE_URL,
          reuseExistingServer: !process.env.CI,
          timeout: 120_000,
        },
      }),
})
