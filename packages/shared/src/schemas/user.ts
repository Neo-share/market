import { z } from 'zod'
import { SUPER_ADMIN_EMAIL, normalizeLoginEmail } from '../rbac'

export const UserIdSchema = z.string().min(1)

export const UserSchema = z.object({
  id: UserIdSchema,
  email: z.string().email(),
  name: z.string().nullable(),
  image: z.string().url().nullable(),
  createdAt: z.date(),
})
export type User = z.infer<typeof UserSchema>

export const RegisterInputSchema = z
  .object({
    email: z.string().email(),
    password: z.string().min(8).max(100),
    name: z.string().min(1).max(50).optional(),
  })
  .refine((v) => v.email.trim().toLowerCase() !== SUPER_ADMIN_EMAIL.toLowerCase(), {
    message: '该邮箱为系统保留账号，无法注册',
    path: ['email'],
  })
export type RegisterInput = z.infer<typeof RegisterInputSchema>

export const LoginInputSchema = z.object({
  /** 支持标准邮箱，或输入 `admin` 映射为内置超级管理员邮箱 */
  email: z
    .string()
    .min(1)
    .transform((s) => normalizeLoginEmail(s))
    .pipe(z.string().email()),
  password: z.string().min(1),
})
export type LoginInput = z.infer<typeof LoginInputSchema>

export const SessionUserSchema = z.object({
  id: UserIdSchema,
  email: z.string().email(),
  name: z.string().nullable(),
  image: z.string().nullable(),
})
export type SessionUser = z.infer<typeof SessionUserSchema>

export const AdminUserRoleRowSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
})
export type AdminUserRoleRow = z.infer<typeof AdminUserRoleRowSchema>

export const AdminUserRoleRowListSchema = z.array(AdminUserRoleRowSchema)

/** 管理后台列表行（不含密码哈希） */
export const AdminUserRowSchema = z.object({
  id: UserIdSchema,
  email: z.string().email(),
  name: z.string().nullable(),
  image: z.string().nullable(),
  emailVerified: z.date().nullable(),
  createdAt: z.date(),
  /** 是否允许凭证登录 */
  accountEnabled: z.boolean(),
  /** 是否设置了邮箱密码（不暴露哈希本身） */
  hasPassword: z.boolean(),
  roles: z.array(AdminUserRoleRowSchema),
})
export type AdminUserRow = z.infer<typeof AdminUserRowSchema>

/** 管理员创建用户：邮箱/密码/姓名（不含角色；角色由前端复选框写入 mutation 的 roleIds） */
export const UserAdminCreateFormSchema = z
  .object({
    email: z.string().email(),
    password: z.string().min(8).max(100),
    /** 可为空字符串，服务端存为 null */
    name: z.string().max(50).optional(),
  })
  .refine((v) => v.email.trim().toLowerCase() !== SUPER_ADMIN_EMAIL.toLowerCase(), {
    message: '该邮箱为系统保留账号',
    path: ['email'],
  })
export type UserAdminCreateFormValues = z.infer<typeof UserAdminCreateFormSchema>

/** 管理员创建用户（含初始角色，至少一个；供 tRPC 入参校验） */
export const UserAdminCreateInputSchema = UserAdminCreateFormSchema.and(
  z.object({
    roleIds: z.array(z.string().min(1)).min(1, '至少选择一个角色'),
  }),
)
export type UserAdminCreateInput = z.infer<typeof UserAdminCreateInputSchema>

export const UserAdminSetRolesInputSchema = z.object({
  userId: UserIdSchema,
  roleIds: z.array(z.string().min(1)).min(1, '至少保留一个角色'),
})
export type UserAdminSetRolesInput = z.infer<typeof UserAdminSetRolesInputSchema>

export const UserAdminListInputSchema = z.object({
  skip: z.number().int().min(0).default(0),
  take: z.number().int().min(1).max(100).default(20),
})
export type UserAdminListInput = z.infer<typeof UserAdminListInputSchema>

export const UserAdminListOutputSchema = z.object({
  items: z.array(AdminUserRowSchema),
  total: z.number().int().min(0),
})
export type UserAdminListOutput = z.infer<typeof UserAdminListOutputSchema>

export const UserAdminSetEnabledInputSchema = z.object({
  userId: UserIdSchema,
  accountEnabled: z.boolean(),
})
export type UserAdminSetEnabledInput = z.infer<typeof UserAdminSetEnabledInputSchema>

export const UserAdminResetPasswordInputSchema = z.object({
  userId: UserIdSchema,
  newPassword: z.string().min(8).max(100),
})
export type UserAdminResetPasswordInput = z.infer<typeof UserAdminResetPasswordInputSchema>
