import { hkdf } from '@panva/hkdf'
import { COOKIE_NAME, COOKIE_NAME_SECURE, hasSuperAdminRole } from '@repo/shared'
import type { FastifyPluginAsync } from 'fastify'
import fp from 'fastify-plugin'
import { jwtDecrypt } from 'jose'
import { env } from '../config/env'

export interface AuthedUser {
  id: string
  email: string
  name: string | null
  image: string | null
  /** RBAC：用户拥有的全部角色编码 */
  roleCodes: string[]
  /** 权限点编码列表；超级管理员为 `['*']` */
  permissionCodes: string[]
}

declare module 'fastify' {
  interface FastifyRequest {
    user: AuthedUser | null
  }
}

/**
 * Auth.js v5 使用的 JWE（A256CBC-HS512）加密 cookie。
 * 为了在 Fastify 侧验证同一 cookie，需要用相同的 HKDF 派生密钥。
 * 参考：https://authjs.dev/concepts/session-strategies#jwt
 */
async function deriveEncryptionKey(secret: string, salt: string): Promise<Uint8Array> {
  return await hkdf('sha256', secret, salt, `Auth.js Generated Encryption Key (${salt})`, 64)
}

const getCookieNameForEnv = () => (env.NODE_ENV === 'production' ? COOKIE_NAME_SECURE : COOKIE_NAME)

/**
 * fastify-plugin: 从 cookie 解析 Auth.js JWT，挂到 request.user。
 * 失败静默（request.user = null），由各 protectedProcedure 自己拒绝。
 */
const authPlugin: FastifyPluginAsync = async (app) => {
  app.decorateRequest('user', null)

  app.addHook('onRequest', async (request) => {
    request.user = null
    const cookieName = getCookieNameForEnv()
    /** `@fastify/cookie` 运行时注入；web 通过 `@repo/trpc` 连带 typecheck api 时未必解析到插件声明 */
    const cookies = (request as { cookies?: Record<string, string | undefined> }).cookies
    const token = cookies?.[cookieName]
    if (!token) return

    try {
      const salt = cookieName
      const key = await deriveEncryptionKey(env.AUTH_SECRET, salt)
      const { payload } = await jwtDecrypt(token, key, {
        clockTolerance: 15,
      })
      const sub = typeof payload.sub === 'string' ? payload.sub : null
      const email = typeof payload.email === 'string' ? payload.email : null
      if (!sub || !email) return

      const roleCodesStr = typeof payload.roleCodesStr === 'string' ? payload.roleCodesStr : ''
      let roleCodes = roleCodesStr
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
      if (roleCodes.length === 0 && typeof payload.roleCode === 'string') {
        roleCodes = [payload.roleCode]
      }

      const permStr = typeof payload.permissionsStr === 'string' ? payload.permissionsStr : ''
      const permissionCodes = hasSuperAdminRole(roleCodes)
        ? ['*']
        : permStr
          ? permStr
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
          : []

      request.user = {
        id: sub,
        email,
        name: typeof payload.name === 'string' ? payload.name : null,
        image: typeof payload.picture === 'string' ? payload.picture : null,
        roleCodes,
        permissionCodes,
      }
    } catch (err) {
      request.log.debug({ err }, 'auth: invalid session token')
    }
  })
}

export default fp(authPlugin, { name: 'auth' })
