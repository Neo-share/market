'use client'

import { AdminSidebarNav, type AdminSidebarNavItem } from '@/components/admin/admin-sidebar-nav'
import { AdminSidebarNavRail } from '@/components/admin/admin-sidebar-nav-rail'
import { useAdminSidebarShell } from '@/components/admin/admin-sidebar-shell-context'
import { AdminSidebarToggle } from '@/components/admin/admin-sidebar-toggle'
import { TooltipProvider } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import type { ReactNode } from 'react'

type AdminAppShellFrameProps = {
  dashboardItem: AdminSidebarNavItem | null
  systemItems: AdminSidebarNavItem[]
  children: ReactNode
}

export function AdminAppShellFrame({
  dashboardItem,
  systemItems,
  children,
}: AdminAppShellFrameProps) {
  const { sidebarExpanded, sidebarHydrated } = useAdminSidebarShell()

  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex min-h-[min(70vh,560px)] w-full flex-row">
        <aside
          role="complementary"
          aria-label="管理后台导航"
          className={cn(
            'flex shrink-0 flex-col overflow-hidden border-border bg-sidebar transition-[width,border-color] ease-in-out',
            sidebarHydrated ? 'duration-200' : 'duration-0',
            sidebarExpanded ? 'w-52 border-r px-3 py-4' : 'w-14 border-r px-1 py-4',
          )}
        >
          <div
            className={cn(
              'mb-2 flex w-full shrink-0',
              sidebarExpanded ? 'justify-end' : 'justify-center',
            )}
          >
            <AdminSidebarToggle />
          </div>
          {sidebarExpanded ? (
            <AdminSidebarNav dashboardItem={dashboardItem} systemItems={systemItems} />
          ) : (
            <AdminSidebarNavRail dashboardItem={dashboardItem} systemItems={systemItems} />
          )}
        </aside>
        <div
          className={cn(
            'min-w-0 flex-1 py-2 ease-in-out',
            sidebarHydrated ? 'transition-[padding] duration-200' : 'transition-none',
            sidebarExpanded ? 'pl-6' : 'pl-3',
          )}
        >
          {children}
        </div>
      </div>
    </TooltipProvider>
  )
}
