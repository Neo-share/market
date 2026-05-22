import { type Page, expect, test } from '@playwright/test'

/** 与 `packages/db/prisma/seed.ts` / 登录页说明一致；CI 栈在 migrate 后会执行 seed */
const superAdminLogin = process.env.E2E_SUPER_ADMIN_EMAIL ?? 'admin'
const superAdminPassword = process.env.E2E_SUPER_ADMIN_PASSWORD ?? 'admin123'

async function loginAsSuperAdmin(page: Page, callbackUrl = '/admin') {
  await page.goto(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`)
  await page.getByLabel('邮箱或 admin').fill(superAdminLogin)
  await page.getByLabel('Password', { exact: true }).fill(superAdminPassword)
  await page.getByRole('button', { name: 'Log in' }).click()
}

test.describe('admin console', { tag: ['@critical', '@full'] }, () => {
  test('admin area redirects to login with callback when unauthenticated', async ({ page }) => {
    await page.goto('/admin')
    await expect(page).toHaveURL(/\/login\?callbackUrl=/)
    const raw = new URL(page.url()).searchParams.get('callbackUrl') ?? ''
    expect(decodeURIComponent(raw)).toBe('/admin')
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
  })

  test('super admin can open admin dashboard after credentials login', async ({ page }) => {
    await loginAsSuperAdmin(page)
    await expect(page).toHaveURL('/admin')
    await expect(page.getByRole('heading', { level: 1, name: '工作台' })).toBeVisible()
    // 若依式壳：顶栏与侧栏均渲染菜单，断言限定在侧栏避免 strict mode 冲突
    const sidebar = page.getByRole('complementary')
    await expect(sidebar.getByRole('link', { name: '用户管理', exact: true })).toBeVisible()
    await expect(sidebar.getByRole('link', { name: '部门管理', exact: true })).toBeVisible()
  })

  test('super admin can open system module pages from sidebar', async ({ page }) => {
    await loginAsSuperAdmin(page)
    const sidebar = page.getByRole('complementary')
    const cases = [
      {
        link: '部门管理',
        path: '/admin/system/depts',
        title: '部门管理',
        listHeading: '部门列表',
      },
      {
        link: '岗位管理',
        path: '/admin/system/posts',
        title: '岗位管理',
        listHeading: '岗位列表',
      },
      {
        link: '字典管理',
        path: '/admin/system/dicts',
        title: '字典管理',
        listHeading: '字典类型列表',
      },
      {
        link: '参数管理',
        path: '/admin/system/configs',
        title: '参数管理',
        listHeading: '参数列表',
      },
      {
        link: '公告通知',
        path: '/admin/system/notices',
        title: '公告通知',
        listHeading: '公告通知列表',
      },
    ] as const
    for (const c of cases) {
      await sidebar.getByRole('link', { name: c.link, exact: true }).click()
      await expect(page).toHaveURL(c.path)
      await expect(page.getByRole('heading', { level: 1, name: c.title })).toBeVisible()
      await expect(page.getByRole('heading', { name: c.listHeading })).toBeVisible()
    }
  })
})
