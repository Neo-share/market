'use client'
// 将 RSC 取得的 session 注入客户端 NextAuth Provider
/**
 * RSC 是 "React Server Components" 的缩写，
 * 指可以在服务端渲染、并且不会包含在浏览器中的 React 组件。
 * 它们允许你在服务端安全地获取数据、减少前端 bundle 体积、提升渲染性能。
 * RSC 由 Next.js 13 及以上版本原生支持，常用于数据密集型或需要安全访问服务端资源的组件开发。
 */

import type { Session } from 'next-auth'
import { SessionProvider as NextAuthSessionProvider } from 'next-auth/react'
import type { ReactNode } from 'react'

export function SessionProvider({
  children,
  session,
}: {
  children: ReactNode
  session: Session | null
}) {
  return <NextAuthSessionProvider session={session}>{children}</NextAuthSessionProvider>
}
