'use client'

import { usePersistedBoolean } from '@/hooks/use-persisted-boolean'
import { type ReactNode, createContext, useCallback, useContext, useMemo } from 'react'

const SIDEBAR_EXPANDED_STORAGE_KEY = 'admin.sidebar.horizontalExpanded'

type AdminSidebarShellContextValue = {
  isAdminSection: boolean
  sidebarExpanded: boolean
  sidebarHydrated: boolean
  toggleSidebar: () => void
}

const AdminSidebarShellContext = createContext<AdminSidebarShellContextValue | null>(null)

export function AdminSidebarShellProvider({
  isAdminSection,
  children,
}: {
  isAdminSection: boolean
  children: ReactNode
}) {
  const [sidebarExpanded, setSidebarExpanded, sidebarHydrated] = usePersistedBoolean(
    SIDEBAR_EXPANDED_STORAGE_KEY,
    true,
  )

  const toggleSidebar = useCallback(() => {
    setSidebarExpanded((prev) => !prev)
  }, [setSidebarExpanded])

  const value = useMemo(
    () => ({
      isAdminSection,
      sidebarExpanded,
      sidebarHydrated,
      toggleSidebar,
    }),
    [isAdminSection, sidebarExpanded, sidebarHydrated, toggleSidebar],
  )

  return (
    <AdminSidebarShellContext.Provider value={value}>{children}</AdminSidebarShellContext.Provider>
  )
}

export function useAdminSidebarShell() {
  const ctx = useContext(AdminSidebarShellContext)
  if (!ctx) {
    throw new Error('useAdminSidebarShell must be used within AdminSidebarShellProvider')
  }
  return ctx
}

export function useAdminSidebarShellOptional() {
  return useContext(AdminSidebarShellContext)
}
