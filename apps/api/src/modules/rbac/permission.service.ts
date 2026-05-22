import type { Context } from '../../trpc/context'

export async function listPermissionsForSuperAdmin(ctx: Context) {
  return ctx.prisma.permission.findMany({
    orderBy: { code: 'asc' },
    select: { id: true, code: true, name: true },
  })
}
