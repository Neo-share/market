import { AdminSidebarShellProvider } from '@/components/admin/admin-sidebar-shell-context'
import { TrpcProvider } from '@/lib/trpc/Provider'
import { cn } from '@/lib/utils'
import type { ReactNode } from 'react'
import './globals.css'
import { GeistSans } from 'geist/font/sans'

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN" className={cn('font-sans', GeistSans.variable)}>
      <body className="min-h-screen bg-background text-foreground">
        <AdminSidebarShellProvider isAdminSection={true}>
          <TrpcProvider>{children}</TrpcProvider>
        </AdminSidebarShellProvider>
      </body>
    </html>
  )
}
