import { auth } from '@/auth'
import { AdminAppShell } from '@/components/admin/admin-app-shell'
import {
  ADMIN_ENTRY_MENU_PERMISSION_CODES,
  ROUTES,
  hasRbacPermission,
  hasSuperAdminRole,
} from '@repo/shared'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'

export default async function AdminSectionLayout({ children }: { children: ReactNode }) {
  const session = await auth()
  if (!session?.user?.email) {
    redirect(`${ROUTES.login}?callbackUrl=${encodeURIComponent(ROUTES.admin)}`)
  }
  const codes = session.user.permissionCodes ?? []
  const roles = session.user.roleCodes ?? []
  const allowed =
    hasSuperAdminRole(roles) ||
    ADMIN_ENTRY_MENU_PERMISSION_CODES.some((code) => hasRbacPermission(codes, code))
  if (!allowed) {
    redirect('/')
  }
  return <AdminAppShell>{children}</AdminAppShell>
}
