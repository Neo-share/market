'use client'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { ROUTES } from '@repo/shared'
import { User } from 'lucide-react'
import { signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { DropdownMenu } from 'radix-ui'

type ProtectedUserMenuProps = {
  email: string
  image?: string | null
}

export function ProtectedUserMenu({ email, image }: ProtectedUserMenuProps) {
  const router = useRouter()
  const initial = email.trim().charAt(0).toUpperCase() || '?'

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="relative size-9 shrink-0 rounded-full border border-border bg-muted/40 p-0"
          aria-label="打开账户菜单"
        >
          {image ? (
            // 外链头像（如 OAuth）不经过 next/image，避免 remotePatterns 维护成本
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" className="size-9 rounded-full object-cover" />
          ) : (
            <span className="flex size-9 items-center justify-center text-sm font-medium text-foreground">
              {initial}
            </span>
          )}
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          sideOffset={6}
          align="end"
          className={cn(
            'z-50 min-w-[10rem] overflow-hidden rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md',
            'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
            'data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2',
          )}
        >
          <div className="flex items-center space-x-2 px-2 py-1.5 text-xs text-muted-foreground">
            <User className="size-3.5 shrink-0 opacity-70" aria-hidden />
            <span className="min-w-0 truncate" title={email}>
              {email}
            </span>
          </div>
          <DropdownMenu.Separator className="-mx-1 my-1 h-px bg-border" />
          <DropdownMenu.Item
            className="relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50"
            onSelect={(e) => {
              e.preventDefault()
              router.push(ROUTES.account)
            }}
          >
            个人中心
          </DropdownMenu.Item>
          <DropdownMenu.Item
            className="relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50"
            onSelect={(e) => {
              e.preventDefault()
              void signOut({ callbackUrl: ROUTES.home })
            }}
          >
            退出登录
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
