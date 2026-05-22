'use client'

import { isAdminSidebarNavActive } from '@/components/admin/admin-sidebar-nav-utils'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

type AdminSidebarNavLinkProps = {
  href: string
  label: string
  compact?: boolean
  children?: ReactNode
  className?: string
}

export function AdminSidebarNavLink({
  href,
  label,
  compact = false,
  children,
  className,
}: AdminSidebarNavLinkProps) {
  const pathname = usePathname()
  const active = isAdminSidebarNavActive(pathname, href)

  const link = (
    <Link
      href={href}
      aria-label={compact ? label : undefined}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'rounded-md text-sm text-sidebar-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring',
        active && 'bg-sidebar-accent font-medium text-sidebar-accent-foreground',
        compact ? 'flex size-9 items-center justify-center p-0' : 'block px-2 py-2',
        className,
      )}
    >
      {children ?? label}
    </Link>
  )

  if (!compact) return link

  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right" sideOffset={10}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}
