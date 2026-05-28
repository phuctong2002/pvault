/**
 * T-33 — Test suite 3: Authentication flow
 *
 * Covers:
 *   1. Unauthenticated access to /admin/* → redirect to /admin/login
 *   2. Login with wrong credentials → error message shown
 *   3. Login with correct credentials → redirect to /admin/dashboard
 *   4. Logout → redirect back to login
 */
import { expect, test } from '@playwright/test'

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? 'admin@promptvault.io'
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? 'changeme'

test.describe('Auth flow', () => {
  test('unauthenticated access to /admin/dashboard redirects to login', async ({ page }) => {
    await page.goto('/admin/dashboard')
    await expect(page).toHaveURL(/\/admin\/login/)
  })

  test('unauthenticated access to /admin/prompts redirects to login', async ({ page }) => {
    await page.goto('/admin/prompts')
    await expect(page).toHaveURL(/\/admin\/login/)
  })

  test('login with wrong password shows error', async ({ page }) => {
    await page.goto('/admin/login')
    await page.getByLabel(/email/i).fill(ADMIN_EMAIL)
    await page.getByLabel(/mật khẩu|password/i).fill('wrong-password-123')
    await page.getByRole('button', { name: /đăng nhập|login/i }).click()
    await expect(page.getByText(/sai|không đúng|invalid|incorrect/i)).toBeVisible({
      timeout: 5_000,
    })
    await expect(page).toHaveURL(/\/admin\/login/)
  })

  test('login with correct credentials lands on dashboard', async ({ page }) => {
    await page.goto('/admin/login')
    await page.getByLabel(/email/i).fill(ADMIN_EMAIL)
    await page.getByLabel(/mật khẩu|password/i).fill(ADMIN_PASSWORD)
    await page.getByRole('button', { name: /đăng nhập|login/i }).click()
    await expect(page).toHaveURL(/\/admin\/dashboard/, { timeout: 8_000 })
    // Dashboard heading
    await expect(page.getByRole('heading', { name: /dashboard|tổng quan/i })).toBeVisible()
  })

  test('logout returns to login page', async ({ page }) => {
    // Login first
    await page.goto('/admin/login')
    await page.getByLabel(/email/i).fill(ADMIN_EMAIL)
    await page.getByLabel(/mật khẩu|password/i).fill(ADMIN_PASSWORD)
    await page.getByRole('button', { name: /đăng nhập|login/i }).click()
    await page.waitForURL(/\/admin\/dashboard/)

    // Logout
    await page.getByRole('button', { name: /logout|đăng xuất/i }).click()
    await expect(page).toHaveURL(/\/admin\/login/, { timeout: 5_000 })
  })
})
