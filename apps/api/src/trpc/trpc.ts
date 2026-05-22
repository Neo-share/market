import { hasRbacPermission, hasSuperAdminRole } from '@repo/shared'
import { TRPCError, initTRPC } from '@trpc/server'
import superjson from 'superjson'
import type { Context } from './context'

const t = initTRPC.context<Context>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        cause:
          error.cause instanceof Error
            ? { name: error.cause.name, message: error.cause.message }
            : undefined,
      },
    }
  },
})

export const router = t.router
export const middleware = t.middleware
export const publicProcedure = t.procedure

const enforceUser = t.middleware(({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Login required' })
  }
  return next({
    ctx: { ...ctx, user: ctx.user },
  })
})

export const protectedProcedure = t.procedure.use(enforceUser)

const enforceSuperAdmin = t.middleware(({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Login required' })
  }
  if (!hasSuperAdminRole(ctx.user.roleCodes)) {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Super admin only' })
  }
  return next({ ctx: { ...ctx, user: ctx.user } })
})

/** 已登录且角色为 super_admin */
export const superAdminProcedure = protectedProcedure.use(enforceSuperAdmin)

function requirePermission(permissionCode: string) {
  return t.middleware(({ ctx, next }) => {
    if (!ctx.user) {
      throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Login required' })
    }
    if (!hasRbacPermission(ctx.user.permissionCodes, permissionCode)) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: `Missing permission: ${permissionCode}`,
      })
    }
    return next({ ctx: { ...ctx, user: ctx.user } })
  })
}

/** 已登录且具备指定权限码（超级管理员的 `*` 视为全部） */
export function permissionProcedure(permissionCode: string) {
  return protectedProcedure.use(requirePermission(permissionCode))
}
