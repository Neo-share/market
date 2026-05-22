import { z } from 'zod'

export const RoleRowSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  isSystem: z.boolean(),
  userCount: z.number().int().min(0),
  permissionCount: z.number().int().min(0),
})
export type RoleRow = z.infer<typeof RoleRowSchema>

/** 角色编码：小写字母、数字、下划线，与 seed 中内置角色风格一致 */
const roleCodeSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-z0-9_]+$/, '仅允许小写字母、数字与下划线')

export const RbacRoleCreateInputSchema = z.object({
  code: roleCodeSchema,
  name: z.string().min(1).max(128),
  description: z.string().max(500).optional().nullable(),
  permissionIds: z.array(z.string().min(1)).default([]),
})
export type RbacRoleCreateInput = z.infer<typeof RbacRoleCreateInputSchema>

export const RbacRoleUpdateInputSchema = z.object({
  id: z.string().min(1),
  /** 非内置角色可改编码；内置角色忽略此字段 */
  code: roleCodeSchema.optional(),
  name: z.string().min(1).max(128).optional(),
  description: z.string().max(500).optional().nullable(),
  /** 传入则整体替换角色已绑定的权限集合 */
  permissionIds: z.array(z.string().min(1)).optional(),
})
export type RbacRoleUpdateInput = z.infer<typeof RbacRoleUpdateInputSchema>

export const RbacRoleIdInputSchema = z.object({
  id: z.string().min(1),
})
export type RbacRoleIdInput = z.infer<typeof RbacRoleIdInputSchema>

export const RbacRoleDetailSchema = RoleRowSchema.extend({
  permissionIds: z.array(z.string()),
})
export type RbacRoleDetail = z.infer<typeof RbacRoleDetailSchema>

export const PermissionRowSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
})
export type PermissionRow = z.infer<typeof PermissionRowSchema>

/**
 * 菜单类型对齐若依语义：
 * - DIRECTORY：目录（通常仅分组）
 * - MENU：可路由菜单
 * - BUTTON：按钮权限项（不参与侧边导航）
 */
export const RbacMenuTypeSchema = z.enum(['DIRECTORY', 'MENU', 'BUTTON'])
export type RbacMenuType = z.infer<typeof RbacMenuTypeSchema>

/** 菜单状态：ACTIVE=启用，DISABLED=停用 */
export const RbacMenuStatusSchema = z.enum(['ACTIVE', 'DISABLED'])
export type RbacMenuStatus = z.infer<typeof RbacMenuStatusSchema>

export const MenuRowSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  path: z.string().nullable(),
  parentId: z.string().nullable(),
  sortOrder: z.number().int(),
  permissionCode: z.string().nullable(),
  menuType: RbacMenuTypeSchema,
  component: z.string().nullable(),
  query: z.string().nullable(),
  icon: z.string().nullable(),
  isFrame: z.boolean(),
  isCache: z.boolean(),
  visible: z.boolean(),
  status: RbacMenuStatusSchema,
  alwaysShow: z.boolean(),
})
export type MenuRow = z.infer<typeof MenuRowSchema>

export type MenuTreeItem = {
  code: string
  name: string
  path: string | null
  sortOrder: number
  menuType: RbacMenuType
  component: string | null
  query: string | null
  icon: string | null
  permissionCode: string | null
  isFrame: boolean
  isCache: boolean
  visible: boolean
  status: RbacMenuStatus
  alwaysShow: boolean
  children: MenuTreeItem[]
}

export const MenuTreeItemSchema: z.ZodType<MenuTreeItem> = z.lazy(() =>
  z.object({
    code: z.string(),
    name: z.string(),
    path: z.string().nullable(),
    sortOrder: z.number(),
    menuType: RbacMenuTypeSchema,
    component: z.string().nullable(),
    query: z.string().nullable(),
    icon: z.string().nullable(),
    permissionCode: z.string().nullable(),
    isFrame: z.boolean(),
    isCache: z.boolean(),
    visible: z.boolean(),
    status: RbacMenuStatusSchema,
    alwaysShow: z.boolean(),
    children: z.array(MenuTreeItemSchema),
  }),
)

const menuCodeSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[a-z0-9_]+$/, '仅允许小写字母、数字与下划线')

export const RbacMenuListInputSchema = z.object({
  keyword: z.string().trim().max(128).default(''),
  status: RbacMenuStatusSchema.nullable().default(null),
  menuType: RbacMenuTypeSchema.nullable().default(null),
})
export type RbacMenuListInput = z.infer<typeof RbacMenuListInputSchema>

export const RbacMenuCreateInputSchema = z.object({
  code: menuCodeSchema,
  name: z.string().min(1).max(128),
  menuType: RbacMenuTypeSchema.default('MENU'),
  path: z.string().max(256).optional().nullable(),
  parentId: z.string().min(1).optional().nullable(),
  sortOrder: z.number().int().min(0).max(999_999).optional().default(0),
  permissionCode: z.string().min(1).max(128).optional().nullable(),
  component: z.string().max(256).optional().nullable(),
  query: z.string().max(256).optional().nullable(),
  icon: z.string().max(128).optional().nullable(),
  isFrame: z.boolean().optional().default(false),
  isCache: z.boolean().optional().default(false),
  visible: z.boolean().optional().default(true),
  status: RbacMenuStatusSchema.optional().default('ACTIVE'),
  alwaysShow: z.boolean().optional().default(false),
})
export type RbacMenuCreateInput = z.infer<typeof RbacMenuCreateInputSchema>

export const RbacMenuUpdateInputSchema = z.object({
  id: z.string().min(1),
  code: menuCodeSchema.optional(),
  name: z.string().min(1).max(128).optional(),
  menuType: RbacMenuTypeSchema.optional(),
  path: z.string().max(256).nullable().optional(),
  parentId: z.string().min(1).nullable().optional(),
  sortOrder: z.number().int().min(0).max(999_999).optional(),
  permissionCode: z.string().min(1).max(128).nullable().optional(),
  component: z.string().max(256).nullable().optional(),
  query: z.string().max(256).nullable().optional(),
  icon: z.string().max(128).nullable().optional(),
  isFrame: z.boolean().optional(),
  isCache: z.boolean().optional(),
  visible: z.boolean().optional(),
  status: RbacMenuStatusSchema.optional(),
  alwaysShow: z.boolean().optional(),
})
export type RbacMenuUpdateInput = z.infer<typeof RbacMenuUpdateInputSchema>

export const RbacMenuIdInputSchema = z.object({
  id: z.string().min(1),
})
export type RbacMenuIdInput = z.infer<typeof RbacMenuIdInputSchema>
