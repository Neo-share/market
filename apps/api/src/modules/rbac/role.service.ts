import type { RbacRoleCreateInput, RbacRoleIdInput, RbacRoleUpdateInput } from '@repo/shared'
import { TRPCError } from '@trpc/server'
import type { Context } from '../../trpc/context'

function mapRoleRow(r: {
  id: string
  code: string
  name: string
  description: string | null
  isSystem: boolean
  _count: { users: number; permissions: number }
}) {
  return {
    id: r.id,
    code: r.code,
    name: r.name,
    description: r.description,
    isSystem: r.isSystem,
    userCount: r._count.users,
    permissionCount: r._count.permissions,
  }
}

export async function listRolesForSuperAdmin(ctx: Context) {
  const roles = await ctx.prisma.role.findMany({
    orderBy: { code: 'asc' },
    include: {
      _count: { select: { users: true, permissions: true } },
    },
  })
  return roles.map(mapRoleRow)
}

export async function getRoleForSuperAdmin(ctx: Context, input: RbacRoleIdInput) {
  const r = await ctx.prisma.role.findUnique({
    where: { id: input.id },
    include: {
      permissions: { select: { id: true } },
      _count: { select: { users: true, permissions: true } },
    },
  })
  if (!r) {
    throw new TRPCError({ code: 'NOT_FOUND', message: '角色不存在' })
  }
  return {
    ...mapRoleRow(r),
    permissionIds: r.permissions.map((p) => p.id),
  }
}

async function assertPermissionIdsExist(ctx: Context, ids: string[]) {
  if (ids.length === 0) return
  const found = await ctx.prisma.permission.findMany({
    where: { id: { in: ids } },
    select: { id: true },
  })
  if (found.length !== ids.length) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: '存在无效的权限 id' })
  }
}

export async function createRoleForSuperAdmin(ctx: Context, input: RbacRoleCreateInput) {
  const dup = await ctx.prisma.role.findUnique({ where: { code: input.code } })
  if (dup) {
    throw new TRPCError({ code: 'CONFLICT', message: '角色编码已存在' })
  }
  await assertPermissionIdsExist(ctx, input.permissionIds)
  const created = await ctx.prisma.role.create({
    data: {
      code: input.code,
      name: input.name,
      description: input.description ?? null,
      isSystem: false,
      permissions:
        input.permissionIds.length > 0
          ? { connect: input.permissionIds.map((id) => ({ id })) }
          : undefined,
    },
    include: { _count: { select: { users: true, permissions: true } } },
  })
  return mapRoleRow(created)
}

export async function updateRoleForSuperAdmin(ctx: Context, input: RbacRoleUpdateInput) {
  const existing = await ctx.prisma.role.findUnique({
    where: { id: input.id },
    include: { _count: { select: { users: true, permissions: true } } },
  })
  if (!existing) {
    throw new TRPCError({ code: 'NOT_FOUND', message: '角色不存在' })
  }
  if (input.code !== undefined && existing.isSystem && input.code !== existing.code) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: '内置角色不可修改编码' })
  }
  if (input.code !== undefined && input.code !== existing.code) {
    const dup = await ctx.prisma.role.findUnique({ where: { code: input.code } })
    if (dup) {
      throw new TRPCError({ code: 'CONFLICT', message: '角色编码已被占用' })
    }
  }
  if (input.permissionIds) {
    await assertPermissionIdsExist(ctx, input.permissionIds)
  }

  const updated = await ctx.prisma.role.update({
    where: { id: input.id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.code !== undefined && !existing.isSystem ? { code: input.code } : {}),
      ...(input.permissionIds
        ? {
            permissions: { set: input.permissionIds.map((id) => ({ id })) },
          }
        : {}),
    },
    include: { _count: { select: { users: true, permissions: true } } },
  })
  return mapRoleRow(updated)
}

export async function deleteRoleForSuperAdmin(ctx: Context, input: RbacRoleIdInput) {
  const existing = await ctx.prisma.role.findUnique({
    where: { id: input.id },
    include: { _count: { select: { users: true } } },
  })
  if (!existing) {
    throw new TRPCError({ code: 'NOT_FOUND', message: '角色不存在' })
  }
  if (existing.isSystem) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: '内置角色不可删除' })
  }
  if (existing._count.users > 0) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: '该角色仍有关联用户，请先在用户管理中调整角色后再删除',
    })
  }
  await ctx.prisma.role.delete({ where: { id: input.id } })
  return { ok: true as const }
}
