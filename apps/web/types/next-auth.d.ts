import type { DefaultSession } from 'next-auth'

declare module 'next-auth' {
  interface Session {
    user: DefaultSession['user'] & {
      id: string
      /** 用户拥有的全部角色编码（多角色） */
      roleCodes: string[]
      permissionCodes: string[]
    }
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    /** 逗号分隔的多角色编码 */
    roleCodesStr?: string | null
    /** 旧版单角色 JWT 兼容 */
    roleCode?: string | null
    permissionsStr?: string | null
  }
}
