import type {
  AdminUserRoleRow,
  RegisterInput,
  UserAdminCreateInput,
  UserAdminListInput,
  UserAdminListOutput,
  UserAdminResetPasswordInput,
  UserAdminSetEnabledInput,
  UserAdminSetRolesInput,
} from '@repo/shared'
import { RBAC_ROLE_CODES, SUPER_ADMIN_EMAIL, hasSuperAdminRole } from '@repo/shared'
import { TRPCError } from '@trpc/server'
import bcrypt from 'bcryptjs'
import type { Context } from '../../trpc/context'

export async function me(ctx: Context) {
  if (!ctx.user) return null
  const u = await ctx.prisma.user.findUnique({
    where: { id: ctx.user.id },
    select: { id: true, email: true, name: true, image: true, createdAt: true },
  })
  return u
}

export async function register(ctx: Context, input: RegisterInput) {
  const existing = await ctx.prisma.user.findUnique({ where: { email: input.email } })
  if (existing) {
    throw new TRPCError({ code: 'CONFLICT', message: 'Email already registered' })
  }
  const defaultRole = await ctx.prisma.role.findUnique({
    where: { code: RBAC_ROLE_CODES.USER },
    select: { id: true },
  })
  if (!defaultRole) {
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Default role "user" is not seeded. Run pnpm db:seed.',
    })
  }

  const passwordHash = await bcrypt.hash(input.password, 10)
  const user = await ctx.prisma.user.create({
    data: {
      email: input.email,
      name: input.name,
      passwordHash,
      roles: { connect: { id: defaultRole.id } },
    },
    select: { id: true, email: true, name: true },
  })
  return user
}

export async function listRegisteredUsersForAdmin(
  ctx: Context,
  input: UserAdminListInput,
): Promise<UserAdminListOutput> {
  const [total, rows] = await Promise.all([
    ctx.prisma.user.count(),
    ctx.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      skip: input.skip,
      take: input.take,
      select: {
        id: true,
        email: true,
        name: true,
        image: true,
        emailVerified: true,
        createdAt: true,
        accountEnabled: true,
        passwordHash: true,
        roles: { select: { id: true, code: true, name: true } },
      },
    }),
  ])

  const items = rows.map(({ passwordHash, ...rest }) => ({
    ...rest,
    hasPassword: passwordHash != null && passwordHash.length > 0,
  }))

  return { items, total }
}

/** 可分配给用户的角色（非超管不可见 super_admin 角色） */
export async function listAssignableRoles(ctx: Context): Promise<AdminUserRoleRow[]> {
  const all = await ctx.prisma.role.findMany({
    orderBy: { code: 'asc' },
    select: { id: true, code: true, name: true },
  })
  if (hasSuperAdminRole(ctx.user?.roleCodes)) return all
  return all.filter((r) => r.code !== RBAC_ROLE_CODES.SUPER_ADMIN)
}

async function filterRoleIdsForActor(
  ctx: Context,
  roleIds: string[],
): Promise<{ ids: string[]; superAdminRoleId: string | null }> {
  const superRole = await ctx.prisma.role.findUnique({
    where: { code: RBAC_ROLE_CODES.SUPER_ADMIN },
    select: { id: true },
  })
  const unique = [...new Set(roleIds)]
  const rows = await ctx.prisma.role.findMany({
    where: { id: { in: unique } },
    select: { id: true, code: true },
  })
  const foundIds = new Set(rows.map((r) => r.id))
  const invalid = unique.filter((id) => !foundIds.has(id))
  if (invalid.length > 0) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: `Unknown role id: ${invalid.join(', ')}` })
  }
  let ids = rows.map((r) => r.id)
  if (!hasSuperAdminRole(ctx.user?.roleCodes)) {
    ids = ids.filter((id) => id !== superRole?.id)
  }
  return { ids, superAdminRoleId: superRole?.id ?? null }
}

export async function createUserByAdmin(ctx: Context, input: UserAdminCreateInput) {
  const existing = await ctx.prisma.user.findUnique({ where: { email: input.email } })
  if (existing) {
    throw new TRPCError({ code: 'CONFLICT', message: 'Email already registered' })
  }
  const { ids: roleIds } = await filterRoleIdsForActor(ctx, input.roleIds)
  if (roleIds.length === 0) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: '至少选择一个可分配的角色' })
  }

  const passwordHash = await bcrypt.hash(input.password, 10)
  const user = await ctx.prisma.user.create({
    data: {
      email: input.email.trim(),
      name:
        input.name != null && String(input.name).trim().length > 0
          ? String(input.name).trim()
          : null,
      passwordHash,
      roles: { connect: roleIds.map((id) => ({ id })) },
    },
    select: {
      id: true,
      email: true,
      name: true,
      roles: { select: { id: true, code: true, name: true } },
    },
  })
  return user
}

export async function setUserRolesByAdmin(ctx: Context, input: UserAdminSetRolesInput) {
  const target = await ctx.prisma.user.findUnique({
    where: { id: input.userId },
    include: { roles: { select: { id: true, code: true } } },
  })
  if (!target) {
    throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' })
  }

  const targetWasSuper = target.roles.some((r) => r.code === RBAC_ROLE_CODES.SUPER_ADMIN)
  if (targetWasSuper && !hasSuperAdminRole(ctx.user?.roleCodes)) {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Cannot modify super admin users' })
  }

  const { ids: roleIds, superAdminRoleId } = await filterRoleIdsForActor(ctx, input.roleIds)
  let finalIds = roleIds
  if (target.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase() && superAdminRoleId) {
    if (!finalIds.includes(superAdminRoleId)) {
      finalIds = [...finalIds, superAdminRoleId]
    }
  }
  if (finalIds.length === 0) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: '至少保留一个角色' })
  }

  await ctx.prisma.user.update({
    where: { id: input.userId },
    data: {
      roles: { set: finalIds.map((id) => ({ id })) },
    },
  })

  return ctx.prisma.user.findUniqueOrThrow({
    where: { id: input.userId },
    select: {
      id: true,
      email: true,
      name: true,
      roles: { select: { id: true, code: true, name: true } },
    },
  })
}

async function loadUserForAdminMutation(ctx: Context, userId: string) {
  return ctx.prisma.user.findUnique({
    where: { id: userId },
    include: { roles: { select: { id: true, code: true, name: true } } },
  })
}

function assertActorMayChangeTargetAccount(
  ctx: Context,
  target: { email: string; roles: { code: string }[] },
) {
  const targetWasSuper = target.roles.some((r) => r.code === RBAC_ROLE_CODES.SUPER_ADMIN)
  if (targetWasSuper && !hasSuperAdminRole(ctx.user?.roleCodes)) {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Cannot modify super admin users' })
  }
}

export async function setUserAccountEnabledByAdmin(ctx: Context, input: UserAdminSetEnabledInput) {
  const target = await loadUserForAdminMutation(ctx, input.userId)
  if (!target) {
    throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' })
  }
  assertActorMayChangeTargetAccount(ctx, target)

  if (target.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase() && !input.accountEnabled) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: '不能禁用内置超级管理员账号' })
  }
  if (ctx.user?.id === input.userId && !input.accountEnabled) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: '不能禁用当前登录账号' })
  }

  await ctx.prisma.user.update({
    where: { id: input.userId },
    data: { accountEnabled: input.accountEnabled },
  })
  return { ok: true as const }
}

export async function resetUserPasswordByAdmin(ctx: Context, input: UserAdminResetPasswordInput) {
  const target = await loadUserForAdminMutation(ctx, input.userId)
  if (!target) {
    throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' })
  }
  assertActorMayChangeTargetAccount(ctx, target)

  const passwordHash = await bcrypt.hash(input.newPassword, 10)
  await ctx.prisma.user.update({
    where: { id: input.userId },
    data: { passwordHash },
  })
  return { ok: true as const }
}
