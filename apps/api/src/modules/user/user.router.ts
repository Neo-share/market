import {
  AdminUserRoleRowListSchema,
  RBAC_PERMISSION_CODES,
  RegisterInputSchema,
  UserAdminCreateInputSchema,
  UserAdminListInputSchema,
  UserAdminListOutputSchema,
  UserAdminResetPasswordInputSchema,
  UserAdminSetEnabledInputSchema,
  UserAdminSetRolesInputSchema,
  hasRbacPermission,
} from '@repo/shared'
import { TRPCError } from '@trpc/server'
import {
  middleware,
  permissionProcedure,
  protectedProcedure,
  publicProcedure,
  router,
} from '../../trpc/trpc'
import * as userService from './user.service'

/** 具备「创建用户」或「分配角色」之一即可拉取角色列表（供表单勾选） */
const needUserCreateOrAssignRoles = middleware(({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Login required' })
  }
  const c = ctx.user.permissionCodes
  const ok =
    hasRbacPermission(c, RBAC_PERMISSION_CODES.USER_CREATE) ||
    hasRbacPermission(c, RBAC_PERMISSION_CODES.USER_ASSIGN_ROLES)
  if (!ok) {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Missing user:create or user:assign_roles' })
  }
  return next({ ctx: { ...ctx, user: ctx.user } })
})

export const userRouter = router({
  me: publicProcedure.query(({ ctx }) => userService.me(ctx)),
  register: publicProcedure
    .input(RegisterInputSchema)
    .mutation(({ ctx, input }) => userService.register(ctx, input)),
  whoami: protectedProcedure.query(({ ctx }) => ctx.user),
  /** 分页列出注册用户（不含密码）；需 user:list 权限 */
  listForAdmin: permissionProcedure(RBAC_PERMISSION_CODES.USER_LIST)
    .input(UserAdminListInputSchema)
    .output(UserAdminListOutputSchema)
    .query(({ ctx, input }) => userService.listRegisteredUsersForAdmin(ctx, input)),
  /** 创建/分配角色时可勾选的角色列表 */
  listAssignableRoles: protectedProcedure
    .use(needUserCreateOrAssignRoles)
    .output(AdminUserRoleRowListSchema)
    .query(({ ctx }) => userService.listAssignableRoles(ctx)),
  /** 管理员创建用户并绑定角色；需 user:create */
  createByAdmin: permissionProcedure(RBAC_PERMISSION_CODES.USER_CREATE)
    .input(UserAdminCreateInputSchema)
    .mutation(({ ctx, input }) => userService.createUserByAdmin(ctx, input)),
  /** 覆盖设置用户角色；需 user:assign_roles */
  setRolesByAdmin: permissionProcedure(RBAC_PERMISSION_CODES.USER_ASSIGN_ROLES)
    .input(UserAdminSetRolesInputSchema)
    .mutation(({ ctx, input }) => userService.setUserRolesByAdmin(ctx, input)),
  /** 启用/禁用用户凭证登录；需 user:set_enabled */
  setAccountEnabledByAdmin: permissionProcedure(RBAC_PERMISSION_CODES.USER_SET_ENABLED)
    .input(UserAdminSetEnabledInputSchema)
    .mutation(({ ctx, input }) => userService.setUserAccountEnabledByAdmin(ctx, input)),
  /** 重置用户密码；需 user:reset_password */
  resetPasswordByAdmin: permissionProcedure(RBAC_PERMISSION_CODES.USER_RESET_PASSWORD)
    .input(UserAdminResetPasswordInputSchema)
    .mutation(({ ctx, input }) => userService.resetUserPasswordByAdmin(ctx, input)),
})
