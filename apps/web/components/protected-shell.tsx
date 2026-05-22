'use client'

import { ThemeToggle } from '@/components/ThemeToggle'
import { ProtectedUserMenu } from '@/components/protected-user-menu'
import { ROUTES } from '@repo/shared'
import Link from 'next/link'
import type { ReactNode } from 'react'

type ProtectedShellProps = {
  isAdminSection?: boolean
  email: string
  image?: string | null
  children: ReactNode
}

/** 受保护区顶栏 + 主内容区 */
export function ProtectedShell({ isAdminSection, email, image, children }: ProtectedShellProps) {
  return (
    <div className="min-h-screen">
      <header className="w-full border-b border-border bg-background">
        <div className="flex h-14 w-full items-center justify-between px-4 sm:px-6">
          <nav className="flex min-w-0 flex-1 items-center">
            <Link href={ROUTES.products} className="shrink-0 font-semibold">
              学习平台
            </Link>
            <Link
              href={ROUTES.products}
              className="ml-6 whitespace-nowrap text-sm text-muted-foreground hover:text-foreground"
            >
              商品
            </Link>
            <Link
              href={ROUTES.orders}
              className="ml-4 whitespace-nowrap text-sm text-muted-foreground hover:text-foreground"
            >
              订单
            </Link>
          </nav>
          <div className="flex shrink-0 items-center space-x-3">
            <Link
              href={ROUTES.messages}
              className="whitespace-nowrap text-sm text-muted-foreground hover:text-foreground"
            >
              消息中心
            </Link>
            <ThemeToggle className="h-9 w-9" />
            <ProtectedUserMenu email={email} image={image} />
          </div>
        </div>
      </header>
      <div
        className={
          isAdminSection
            ? 'mx-auto w-full max-w-[min(100%,1480px)] px-4 py-8 sm:px-6 lg:px-8'
            : 'mx-auto max-w-5xl px-6 py-8'
        }
      >
        {children}
      </div>
    </div>
  )
}
