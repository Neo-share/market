import { type Page, expect, test } from '@playwright/test'

/** 与 seed / 登录页一致 */
const testUserEmail = process.env.E2E_SUPER_ADMIN_EMAIL ?? 'admin'
const testUserPassword = process.env.E2E_SUPER_ADMIN_PASSWORD ?? 'admin123'

async function login(page: Page, callbackUrl = '/products') {
  await page.goto(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`)
  await page.getByLabel('邮箱或 admin').fill(testUserEmail)
  await page.getByLabel('Password', { exact: true }).fill(testUserPassword)
  await page.getByRole('button', { name: 'Log in' }).click()
}

test.describe('ecommerce purchase flow', { tag: ['@critical', '@full'] }, () => {
  test('logged-in user can buy a product and see order number', async ({ page }) => {
    await login(page, '/products')
    await expect(page).toHaveURL('/products')
    await expect(page.getByRole('heading', { level: 1, name: '商品列表' })).toBeVisible()

    await page.getByRole('link', { name: '查看详情' }).first().click()
    await expect(page.getByRole('button', { name: '立即购买' })).toBeVisible()

    await page.getByRole('button', { name: '立即购买' }).click()
    await expect(page).toHaveURL('/orders')
    await expect(page.getByRole('heading', { level: 1, name: '我的订单' })).toBeVisible()

    // 最新订单应展示 ORD 开头的订单号
    await expect(page.getByText(/^ORD\d{8}[A-F0-9]{6}$/).first()).toBeVisible()
  })
})
