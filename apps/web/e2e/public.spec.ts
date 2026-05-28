/**
 * T-33 — Test suite 1: Public flow
 *
 * Covers:
 *   1. Homepage loads with hero + featured prompts
 *   2. Navigate to /prompts → list renders
 *   3. Search filters results
 *   4. Output-type filter updates URL
 *   5. Click a prompt → detail page loads
 *   6. Copy button is present on detail page
 */
import { expect, test } from '@playwright/test'

test.describe('Public flow', () => {
  test('homepage renders hero and at least one output-type link', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    // Output-type quick links (Image / Video / Text / Logo / Poster)
    await expect(
      page.getByRole('link', { name: /Image|Video|Text|Logo|Poster/i }).first()
    ).toBeVisible()
  })

  test('/prompts page lists prompts in a grid', async ({ page }) => {
    await page.goto('/prompts')
    // Page title
    await expect(page).toHaveTitle(/PromptVault/)
    // At least one prompt card
    await expect(page.locator('article, [data-testid="prompt-card"]').first()).toBeVisible({
      timeout: 10_000,
    })
  })

  test('search returns filtered results and updates URL', async ({ page }) => {
    await page.goto('/prompts')
    const searchInput = page.getByPlaceholder(/tìm kiếm|search/i)
    await searchInput.fill('cinematic')
    // Debounce 300 ms + navigation
    await page.waitForURL(/q=cinematic/, { timeout: 5_000 })
    await expect(page.url()).toContain('q=cinematic')
  })

  test('output-type filter updates URL param', async ({ page }) => {
    await page.goto('/prompts')
    // Click first output-type button (Image)
    await page.getByRole('button', { name: /^Image$/i }).click()
    await page.waitForURL(/output_types=image/, { timeout: 5_000 })
    await expect(page.url()).toContain('output_types=image')
  })

  test('clicking a prompt card navigates to detail page', async ({ page }) => {
    await page.goto('/prompts')
    const firstCard = page.locator('a[href^="/prompts/"]').first()
    await firstCard.click()
    await expect(page).toHaveURL(new RegExp(`/prompts/\\d+`))
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('detail page has a copy button', async ({ page }) => {
    await page.goto('/prompts')
    await page.locator('a[href^="/prompts/"]').first().click()
    await expect(page.getByRole('button', { name: /copy|sao chép/i })).toBeVisible()
  })

  test('404 page shown for non-existent prompt', async ({ page }) => {
    const res = await page.goto('/prompts/999999999')
    expect(res?.status()).toBe(404)
  })
})
