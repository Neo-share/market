import { auth } from '@/auth'
import { AppToaster } from '@/components/AppToaster'
import { SessionProvider } from '@/components/SessionProvider'
import { ThemeProvider } from '@/components/ThemeProvider'
import { TrpcProvider } from '@/lib/trpc/Provider'
import type { Metadata } from 'next'
import './globals.css'
import { cn } from '@/lib/utils'
import { GeistSans } from 'geist/font/sans'

export const metadata: Metadata = {
  title: '学习平台',
  description: '浏览课程商品、下单购买与管理订单。',
}

// 这是一个异步的 React 服务器组件（Server Component）函数写法，适用于 Next.js 13 及以上的 `app` 目录结构。
// 它导出一个默认的异步函数 `RootLayout`，接受一个解构参数 —— 包含 ReactNode 类型的 `children` 属性。
// 在函数内部可以执行异步操作（如获取 session），并最终返回包含子组件的实际布局（HTML 结构）。
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()

  return (
    <html lang="zh-CN" suppressHydrationWarning className={cn('font-sans', GeistSans.variable)}>
      <body className="min-h-screen antialiased">
        <SessionProvider session={session}>
          <ThemeProvider>
            <TrpcProvider>
              {children}
              <AppToaster />
            </TrpcProvider>
          </ThemeProvider>
        </SessionProvider>
      </body>
    </html>
  )
}
