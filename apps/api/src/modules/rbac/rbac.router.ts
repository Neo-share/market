import {
  RbacMenuCreateInputSchema,
  RbacMenuIdInputSchema,
  RbacMenuListInputSchema,
  RbacMenuUpdateInputSchema,
  RbacRoleCreateInputSchema,
  RbacRoleIdInputSchema,
  RbacRoleUpdateInputSchema,
} from '@repo/shared'
import { protectedProcedure, router, superAdminProcedure } from '../../trpc/trpc'
import * as menuService from './menu.service'
import * as permissionService from './permission.service'
import * as roleService from './role.service'

export const rbacRouter = router({
  /** 当前用户可见的菜单树（按角色权限过滤；超级管理员为全部） */
  myMenuTree: protectedProcedure.query(({ ctx }) => menuService.myMenuTree(ctx)),
  /** 超级管理员：角色列表 */
  listRoles: superAdminProcedure.query(({ ctx }) => roleService.listRolesForSuperAdmin(ctx)),
  /** 超级管理员：单个角色（含已绑定权限 id，供编辑表单） */
  getRole: superAdminProcedure
    .input(RbacRoleIdInputSchema)
    .query(({ ctx, input }) => roleService.getRoleForSuperAdmin(ctx, input)),
  /** 超级管理员：新建自定义角色 */
  createRole: superAdminProcedure
    .input(RbacRoleCreateInputSchema)
    .mutation(({ ctx, input }) => roleService.createRoleForSuperAdmin(ctx, input)),
  /** 超级管理员：更新角色（内置角色不可改编码） */
  updateRole: superAdminProcedure
    .input(RbacRoleUpdateInputSchema)
    .mutation(({ ctx, input }) => roleService.updateRoleForSuperAdmin(ctx, input)),
  /** 超级管理员：删除非内置且无用户的角色 */
  deleteRole: superAdminProcedure
    .input(RbacRoleIdInputSchema)
    .mutation(({ ctx, input }) => roleService.deleteRoleForSuperAdmin(ctx, input)),
  /** 超级管理员：权限点列表 */
  listPermissions: superAdminProcedure.query(({ ctx }) =>
    permissionService.listPermissionsForSuperAdmin(ctx),
  ),
  /** 超级管理员：菜单配置列表 */
  listMenus: superAdminProcedure
    .input(RbacMenuListInputSchema)
    .query(({ ctx, input }) => menuService.listMenusForSuperAdmin(ctx, input)),
  /** 超级管理员：新建菜单 */
  createMenu: superAdminProcedure
    .input(RbacMenuCreateInputSchema)
    .mutation(({ ctx, input }) => menuService.createMenuForSuperAdmin(ctx, input)),
  /** 超级管理员：更新菜单 */
  updateMenu: superAdminProcedure
    .input(RbacMenuUpdateInputSchema)
    .mutation(({ ctx, input }) => menuService.updateMenuForSuperAdmin(ctx, input)),
  /** 超级管理员：删除菜单（内置菜单或有子节点时拒绝） */
  deleteMenu: superAdminProcedure
    .input(RbacMenuIdInputSchema)
    .mutation(({ ctx, input }) => menuService.deleteMenuForSuperAdmin(ctx, input)),
})
