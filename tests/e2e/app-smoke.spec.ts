import { expect, test } from '@playwright/test'

const apiBaseURL = process.env.E2E_API_BASE_URL ?? 'http://127.0.0.1:3001'

/** PR 门禁 @critical：首页、鉴权跳转、API 健康 */
test.describe('app smoke', { tag: ['@critical', '@full'] }, () => {
  test('home page renders marketing headline', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: '学习平台' })).toBeVisible()
    await expect(page.getByRole('link', { name: '登录', exact: true })).toBeVisible()
  })

  test('protected products page redirects to login with callback', async ({ page }) => {
    await page.goto('/products')
    await expect(page).toHaveURL(/\/login\?callbackUrl=/)
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
  })

  test('api health endpoint responds ok', async ({ request }) => {
    const res = await request.get(`${apiBaseURL}/healthz`)
    expect(res.ok()).toBeTruthy()
    await expect(res.json()).resolves.toEqual({
      ok: true,
      service: 'api',
    })
  })
})
