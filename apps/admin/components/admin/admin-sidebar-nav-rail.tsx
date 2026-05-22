'use client'

import type { AdminSidebarNavItem } from '@/components/admin/admin-sidebar-nav'
import { adminSidebarNavIcon } from '@/components/admin/admin-sidebar-nav-icons'
import { AdminSidebarNavLink } from '@/components/admin/admin-sidebar-nav-link'

type AdminSidebarNavRailProps = {
  dashboardItem: AdminSidebarNavItem | null
  systemItems: AdminSidebarNavItem[]
}

export function AdminSidebarNavRail({ dashboardItem, systemItems }: AdminSidebarNavRailProps) {
  const items = [...(dashboardItem ? [dashboardItem] : []), ...systemItems]

  if (items.length === 0) return null

  return (
    <nav
      className="mt-2 flex flex-col items-center space-y-1"
      aria-label="管理后台导航（图标模式）"
    >
      {items.map((item) => {
        const Icon = adminSidebarNavIcon(item.href)
        return (
          <AdminSidebarNavLink key={item.href} href={item.href} label={item.label} compact>
            <Icon className="size-4 shrink-0" aria-hidden />
          </AdminSidebarNavLink>
        )
      })}
    </nav>
  )
}
