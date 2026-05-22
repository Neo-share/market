'use client'

import { useAdminSidebarShell } from '@/components/admin/admin-sidebar-shell-context'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { PanelLeft, PanelLeftClose } from 'lucide-react'

export function AdminSidebarToggle() {
  const { sidebarExpanded, toggleSidebar } = useAdminSidebarShell()

  const label = sidebarExpanded ? '收起侧栏' : '展开侧栏'

  const button = (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="size-8 shrink-0"
      aria-label={label}
      aria-expanded={sidebarExpanded}
      onClick={toggleSidebar}
    >
      {sidebarExpanded ? (
        <PanelLeftClose className="size-4" aria-hidden />
      ) : (
        <PanelLeft className="size-4" aria-hidden />
      )}
    </Button>
  )

  if (sidebarExpanded) return button

  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent side="right" sideOffset={10}>
        {label}
      </TooltipContent>
    </Tooltip>
  )
}
