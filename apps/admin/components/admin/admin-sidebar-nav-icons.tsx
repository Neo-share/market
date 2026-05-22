import { ROUTES } from '@repo/shared'
import {
  Bell,
  BookMarked,
  Briefcase,
  Building2,
  LayoutDashboard,
  type LucideIcon,
  Menu,
  Settings2,
  Shield,
  SlidersHorizontal,
  Users,
} from 'lucide-react'

const ICON_BY_HREF: Record<string, LucideIcon> = {
  [ROUTES.admin]: LayoutDashboard,
  [ROUTES.adminUsers]: Users,
  [ROUTES.adminRbac]: Shield,
  [ROUTES.adminRbacRoles]: Shield,
  [ROUTES.adminRbacMenus]: Menu,
  [ROUTES.adminSystemDepts]: Building2,
  [ROUTES.adminSystemPosts]: Briefcase,
  [ROUTES.adminSystemDicts]: BookMarked,
  [ROUTES.adminSystemConfigs]: SlidersHorizontal,
  [ROUTES.adminSystemNotices]: Bell,
}

const FALLBACK_ICON = Settings2

export function adminSidebarNavIcon(href: string): LucideIcon {
  return ICON_BY_HREF[href] ?? FALLBACK_ICON
}
