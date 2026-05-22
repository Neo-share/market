'use client'

import { AdminSidebarNavLink } from '@/components/admin/admin-sidebar-nav-link'
import { isAdminSidebarNavActive } from '@/components/admin/admin-sidebar-nav-utils'
import { usePersistedBoolean } from '@/hooks/use-persisted-boolean'
import { cn } from '@/lib/utils'
import { ChevronDown } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { Collapsible } from 'radix-ui'
import { useCallback, useEffect } from 'react'

const SYSTEM_GROUP_STORAGE_KEY = 'admin.sidebar.systemGroup.open'

export type AdminSidebarNavItem = {
  href: string
  label: string
  sortOrder: number
}

type AdminSidebarNavProps = {
  dashboardItem: AdminSidebarNavItem | null
  systemItems: AdminSidebarNavItem[]
}

export function AdminSidebarNav({ dashboardItem, systemItems }: AdminSidebarNavProps) {
  const pathname = usePathname()
  const hasActiveSystem = systemItems.some((item) => isAdminSidebarNavActive(pathname, item.href))
  const [systemOpen, setSystemOpen, systemHydrated] = usePersistedBoolean(
    SYSTEM_GROUP_STORAGE_KEY,
    true,
  )

  useEffect(() => {
    if (hasActiveSystem) setSystemOpen(true)
  }, [hasActiveSystem, setSystemOpen])

  const onSystemOpenChange = useCallback(
    (open: boolean) => {
      setSystemOpen(open)
    },
    [setSystemOpen],
  )

  return (
    <div
      className={cn(
        'flex flex-col transition-opacity duration-150',
        !systemHydrated && 'opacity-0',
        systemHydrated && 'opacity-100',
      )}
    >
      {dashboardItem ? (
        <div className="mb-3">
          <p className="mb-2 px-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            概览
          </p>
          <nav className="flex flex-col space-y-1" aria-label="概览">
            <AdminSidebarNavLink href={dashboardItem.href} label={dashboardItem.label} />
          </nav>
        </div>
      ) : null}

      {systemItems.length > 0 ? (
        <Collapsible.Root open={systemOpen} onOpenChange={onSystemOpenChange}>
          <Collapsible.Trigger asChild>
            <button
              type="button"
              className="mb-2 flex w-full items-center justify-between rounded-md px-2 py-2 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground outline-none transition-colors hover:bg-sidebar-accent/80 hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring"
              aria-expanded={systemOpen}
            >
              <span>系统管理</span>
              <ChevronDown
                className={cn(
                  'size-4 shrink-0 transition-transform duration-200',
                  systemOpen && 'rotate-180',
                )}
                aria-hidden
              />
            </button>
          </Collapsible.Trigger>
          <Collapsible.Content className="overflow-hidden">
            <nav className="flex flex-col space-y-1 pb-1" aria-label="系统管理">
              {systemItems.map((item) => (
                <AdminSidebarNavLink key={item.href} href={item.href} label={item.label} />
              ))}
            </nav>
          </Collapsible.Content>
        </Collapsible.Root>
      ) : null}
    </div>
  )
}
