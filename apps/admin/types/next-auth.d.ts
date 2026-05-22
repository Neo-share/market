import type { DefaultSession } from 'next-auth'

declare module 'next-auth' {
  interface Session {
    user: DefaultSession['user'] & {
      id: string
      roleCodes: string[]
      permissionCodes: string[]
    }
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    roleCodesStr?: string | null
    roleCode?: string | null
    permissionsStr?: string | null
  }
}
