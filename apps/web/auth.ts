// 这个文件用于配置和实现 NextAuth 身份验证，结合 Prisma 数据库适配器，支持基于邮箱和密码的登录功能。
// NextAuth 是 Next.js 的一个用于身份验证的库（框架/插件），专为 Next.js 应用提供灵活的认证解决方案。

import { PrismaAdapter } from '@auth/prisma-adapter'
import { prisma } from '@repo/db'
import { LoginInputSchema, hasSuperAdminRole } from '@repo/shared'
import bcrypt from 'bcryptjs'
import NextAuth from 'next-auth'
import type { JWT } from 'next-auth/jwt'
import Credentials from 'next-auth/providers/credentials'

/**
 * Auth.js 签发 JWT 必须配置 secret，否则 credentials 回调会跳 `error=Configuration`。
 * 优先 `AUTH_SECRET`（与 API、根目录 `.env.example` 一致），兼容旧名 `NEXTAUTH_SECRET`。
 * 生产环境禁止无密钥启动；本地未加载根 `.env` 时用占位密钥仅便于开发，勿用于上线。
 */
function getAuthSecret(): string {
  const fromEnv = (process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET)?.trim()
  if (fromEnv) return fromEnv
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      '[auth] 缺少 AUTH_SECRET：请在环境变量中配置（参见仓库根目录 `.env.example`）。',
    )
  }
  console.warn(
    '[auth] 未检测到 AUTH_SECRET / NEXTAUTH_SECRET，已使用开发占位密钥。请在仓库根目录配置 .env（建议 `pnpm dev:web` 以加载 ../../.env）。',
  )
  return 'dev-placeholder-auth-secret-min-32chars!!'
}

async function attachRbacToToken(token: JWT, userId: string) {
  const row = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      roles: { include: { permissions: { select: { code: true } } } },
    },
  })
  const roleCodes = row?.roles.map((r) => r.code) ?? []
  const permissionCodes = hasSuperAdminRole(roleCodes)
    ? ['*']
    : [...new Set(row?.roles.flatMap((r) => r.permissions.map((p) => p.code)) ?? [])]
  token.roleCodesStr = roleCodes.join(',')
  token.permissionsStr = permissionCodes.join(',')
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: 'jwt' },
  secret: getAuthSecret(),
  trustHost: true,
  pages: {
    signIn: '/login',
  },
  providers: [
    Credentials({
      name: 'Email & Password',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(raw) {
        const parsed = LoginInputSchema.safeParse(raw)
        if (!parsed.success) return null
        const { email, password } = parsed.data

        const user = await prisma.user.findUnique({
          where: { email },
          select: {
            id: true,
            email: true,
            name: true,
            image: true,
            passwordHash: true,
            accountEnabled: true,
          },
        })
        if (!user?.passwordHash) return null
        if (!user.accountEnabled) return null

        const ok = await bcrypt.compare(password, user.passwordHash)
        if (!ok) return null

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      // Credentials 首次签发时：优先用 authorize 返回的 id；部分环境下 user.id 可能未合并，则回退到 token.sub
      const idFromUser = user && typeof user.id === 'string' && user.id.length > 0 ? user.id : null
      const idFromToken = typeof token.sub === 'string' && token.sub.length > 0 ? token.sub : null
      const userId = idFromUser ?? idFromToken

      if (user && userId) {
        token.sub = userId
        if (user.email !== undefined) token.email = user.email
        if (user.name !== undefined) token.name = user.name
        if (user.image !== undefined) token.picture = user.image
        await attachRbacToToken(token, userId)
      } else if (
        userId &&
        (token.roleCodesStr === undefined || token.permissionsStr === undefined)
      ) {
        // 续签或旧 cookie 未写入 RBAC 时补全，避免后台误判无权限
        await attachRbacToToken(token, userId)
      }
      return token
    },
    async session({ session, token }) {
      if (token.sub && session.user) {
        session.user.id = token.sub
        const rcRaw = token.roleCodesStr
        session.user.roleCodes =
          typeof rcRaw === 'string' && rcRaw.length > 0
            ? rcRaw
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
            : typeof token.roleCode === 'string'
              ? [token.roleCode]
              : []
        const raw = token.permissionsStr
        session.user.permissionCodes =
          typeof raw === 'string' && raw.length > 0 ? raw.split(',').map((s) => s.trim()) : []
      }
      return session
    },
  },
})
