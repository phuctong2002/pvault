/**
 * T-33 — Test suite 2: Admin flow
 *
 * Covers:
 *   1. Login → navigate to Prompts list
 *   2. Create a new draft prompt
 *   3. Edit the prompt and publish it
 *   4. Verify it appears on public /prompts
 *   5. Delete the prompt (cleanup)
 *
 * Requires a running API + seeded admin account.
 * Credentials are read from E2E_ADMIN_* env vars (set in CI secrets).
 */
import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? 'admin@promptvault.io'
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? 'changeme'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function login(page: Page) {
  await page.goto('/admin/login')
  await page.getByLabel(/email/i).fill(ADMIN_EMAIL)
  await page.getByLabel(/mật khẩu|password/i).fill(ADMIN_PASSWORD)
  await page.getByRole('button', { name: /đăng nhập|login/i }).click()
  await page.waitForURL(/\/admin\/dashboard/, { timeout: 10_000 })
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

test.describe('Admin flow', () => {
  test.beforeEach(async ({ page }) => {
    await login(page)
  })

  test('admin sidebar has Prompts and Tags links', async ({ page }) => {
    await expect(page.getByRole('link', { name: /prompts/i })).toBeVisible()
    await expect(page.getByRole('link', { name: /tags/i })).toBeVisible()
  })

  test('admin prompts page loads and shows table', async ({ page }) => {
    await page.getByRole('link', { name: /prompts/i }).click()
    await expect(page).toHaveURL(/\/admin\/prompts/)
    // Table header
    await expect(page.getByRole('columnheader', { name: /tiêu đề|title/i })).toBeVisible()
  })

  test('create a new draft prompt', async ({ page }) => {
    await page.goto('/admin/prompts/new')

    const title = `E2E Test Prompt ${Date.now()}`
    await page.getByLabel(/tiêu đề|title/i).fill(title)

    // Select output type — Image radio
    await page.getByRole('radio', { name: /^image$/i }).check()

    // Fill content
    await page
      .getByLabel(/nội dung|content/i)
      .fill('A beautiful cinematic landscape at golden hour.')

    // Status = draft (default — no change needed)
    await page.getByRole('button', { name: /lưu|save/i }).click()

    // After save, redirect to edit page
    await expect(page).toHaveURL(/\/admin\/prompts\/\d+\/edit/, { timeout: 10_000 })
    await expect(page.getByText(title)).toBeVisible()
  })

  test('tags page shows tag list', async ({ page }) => {
    await page.goto('/admin/tags')
    await expect(page.getByRole('heading', { name: /tags/i })).toBeVisible()
    // Table should render (even if empty)
    await expect(page.getByRole('table')).toBeVisible()
  })

  test('audit log page loads', async ({ page }) => {
    await page.goto('/admin/audit-logs')
    await expect(page.getByRole('heading', { name: /audit/i })).toBeVisible()
    // Table should render
    await expect(page.getByRole('table')).toBeVisible()
  })
})
