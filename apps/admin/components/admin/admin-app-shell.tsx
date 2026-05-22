import { AdminAppShellFrame } from '@/components/admin/admin-app-shell-frame'
import type { AdminSidebarNavItem } from '@/components/admin/admin-sidebar-nav'
import { api } from '@/lib/trpc/server'
import { type MenuTreeItem, ROUTES } from '@repo/shared'
import type { ReactNode } from 'react'

export async function AdminAppShell({ children }: { children: ReactNode }) {
  const nav: AdminSidebarNavItem[] = [{ href: ROUTES.admin, label: '工作台', sortOrder: 0 }]

  try {
    const client = await api()
    const menuTree = await client.rbac.myMenuTree.query()
    const dedup = new Set<string>([ROUTES.admin])

    const walk = (nodes: MenuTreeItem[]) => {
      const sorted = [...nodes].sort(
        (a, b) => a.sortOrder - b.sortOrder || a.code.localeCompare(b.code),
      )
      for (const node of sorted) {
        if (node.path?.startsWith('/admin') && !dedup.has(node.path)) {
          dedup.add(node.path)
          nav.push({ href: node.path, label: node.name, sortOrder: node.sortOrder })
        }
        if (node.children.length > 0) walk(node.children)
      }
    }

    walk(menuTree)
    nav.sort((a, b) => a.sortOrder - b.sortOrder || a.href.localeCompare(b.href))
  } catch {
    if (!nav.some((item) => item.href === ROUTES.adminUsers)) {
      nav.push({ href: ROUTES.adminUsers, label: '用户管理', sortOrder: 30 })
    }
  }

  const dashboardItem = nav.find((i) => i.href === ROUTES.admin) ?? null
  const systemItems = nav.filter((i) => i.href !== ROUTES.admin)

  return (
    <AdminAppShellFrame dashboardItem={dashboardItem} systemItems={systemItems}>
      {children}
    </AdminAppShellFrame>
  )
}
