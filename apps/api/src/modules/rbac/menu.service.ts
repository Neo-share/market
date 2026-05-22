import type {
  MenuTreeItem,
  RbacMenuCreateInput,
  RbacMenuIdInput,
  RbacMenuListInput,
  RbacMenuStatus,
  RbacMenuType,
  RbacMenuUpdateInput,
} from '@repo/shared'
import { hasRbacPermission, hasSuperAdminRole, isRbacProtectedMenuCode } from '@repo/shared'
import { TRPCError } from '@trpc/server'
import type { Context } from '../../trpc/context'

type MenuFlat = {
  id: string
  code: string
  name: string
  menuType: RbacMenuType
  path: string | null
  component: string | null
  query: string | null
  icon: string | null
  isFrame: boolean
  isCache: boolean
  visible: boolean
  status: RbacMenuStatus
  alwaysShow: boolean
  sortOrder: number
  permissionCode: string | null
  parentId: string | null
}

type MenuWriteDraft = {
  code: string
  name: string
  menuType: RbacMenuType
  path: string | null
  component: string | null
  query: string | null
  icon: string | null
  isFrame: boolean
  isCache: boolean
  visible: boolean
  status: RbacMenuStatus
  alwaysShow: boolean
  sortOrder: number
  permissionCode: string | null
  parentId: string | null
}

const MENU_SELECT = {
  id: true,
  code: true,
  name: true,
  menuType: true,
  path: true,
  component: true,
  query: true,
  icon: true,
  isFrame: true,
  isCache: true,
  visible: true,
  status: true,
  alwaysShow: true,
  parentId: true,
  sortOrder: true,
  permissionCode: true,
} as const

function canSeeMenu(
  ctx: Context,
  permissionCode: string | null,
  permissionCodes: string[],
): boolean {
  if (hasSuperAdminRole(ctx.user?.roleCodes)) return true
  if (!permissionCode) return true
  return hasRbacPermission(permissionCodes, permissionCode)
}

function normalizeNullableString(value: string | null | undefined): string | null {
  if (value == null) return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function normalizeRequiredString(value: string): string {
  const trimmed = value.trim()
  if (trimmed.length === 0) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: '字段不能为空白字符' })
  }
  return trimmed
}

function isExternalHttpUrl(path: string): boolean {
  return /^https?:\/\//i.test(path)
}

function normalizeCreateInput(input: RbacMenuCreateInput): MenuWriteDraft {
  return {
    code: normalizeRequiredString(input.code),
    name: normalizeRequiredString(input.name),
    menuType: input.menuType,
    path: normalizeNullableString(input.path),
    component: normalizeNullableString(input.component),
    query: normalizeNullableString(input.query),
    icon: normalizeNullableString(input.icon),
    isFrame: input.isFrame,
    isCache: input.isCache,
    visible: input.visible,
    status: input.status,
    alwaysShow: input.alwaysShow,
    sortOrder: input.sortOrder ?? 0,
    permissionCode: normalizeNullableString(input.permissionCode),
    parentId: input.parentId ?? null,
  }
}

function mergeUpdateInput(existing: MenuFlat, input: RbacMenuUpdateInput): MenuWriteDraft {
  return {
    code: normalizeRequiredString(input.code ?? existing.code),
    name: normalizeRequiredString(input.name ?? existing.name),
    menuType: input.menuType ?? existing.menuType,
    path: input.path !== undefined ? normalizeNullableString(input.path) : existing.path,
    component:
      input.component !== undefined ? normalizeNullableString(input.component) : existing.component,
    query: input.query !== undefined ? normalizeNullableString(input.query) : existing.query,
    icon: input.icon !== undefined ? normalizeNullableString(input.icon) : existing.icon,
    isFrame: input.isFrame ?? existing.isFrame,
    isCache: input.isCache ?? existing.isCache,
    visible: input.visible ?? existing.visible,
    status: input.status ?? existing.status,
    alwaysShow: input.alwaysShow ?? existing.alwaysShow,
    sortOrder: input.sortOrder ?? existing.sortOrder,
    permissionCode:
      input.permissionCode !== undefined
        ? normalizeNullableString(input.permissionCode)
        : existing.permissionCode,
    parentId: input.parentId !== undefined ? input.parentId : existing.parentId,
  }
}

function normalizeByMenuType(draft: MenuWriteDraft): MenuWriteDraft {
  if (draft.menuType === 'BUTTON') {
    return {
      ...draft,
      path: null,
      component: null,
      query: null,
      isFrame: false,
      isCache: false,
      alwaysShow: false,
    }
  }
  return draft
}

function assertMenuDraft(draft: MenuWriteDraft) {
  if (draft.menuType === 'MENU' && !draft.path) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: '菜单类型必须填写路由地址' })
  }
  if (draft.menuType === 'BUTTON' && !draft.permissionCode) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: '按钮类型必须绑定权限编码' })
  }
  if (draft.isFrame) {
    if (!draft.path || !isExternalHttpUrl(draft.path)) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: '外链菜单必须是 http:// 或 https:// 开头的完整 URL',
      })
    }
  }
}

function isVisibleForNav(menu: MenuFlat): boolean {
  return menu.menuType !== 'BUTTON' && menu.visible && menu.status === 'ACTIVE'
}

function buildTree(nodes: MenuFlat[], parentId: string | null): MenuTreeItem[] {
  return nodes
    .filter((n) => n.parentId === parentId)
    .map((n) => ({
      code: n.code,
      name: n.name,
      menuType: n.menuType,
      path: n.path,
      component: n.component,
      query: n.query,
      icon: n.icon,
      permissionCode: n.permissionCode,
      isFrame: n.isFrame,
      isCache: n.isCache,
      visible: n.visible,
      status: n.status,
      alwaysShow: n.alwaysShow,
      sortOrder: n.sortOrder,
      children: buildTree(nodes, n.id),
    }))
}

export async function myMenuTree(ctx: Context): Promise<MenuTreeItem[]> {
  if (!ctx.user) return []
  const permissionCodes = ctx.user.permissionCodes ?? []
  const rows = await ctx.prisma.menu.findMany({
    orderBy: [{ sortOrder: 'asc' }, { code: 'asc' }],
    select: MENU_SELECT,
  })
  const rowById = new Map(rows.map((r) => [r.id, r]))
  const visibleRows = rows.filter(
    (r) => canSeeMenu(ctx, r.permissionCode, permissionCodes) && isVisibleForNav(r),
  )

  const withAncestors = new Set<string>()
  for (const r of visibleRows) {
    let pid: string | null = r.parentId
    withAncestors.add(r.id)
    while (pid) {
      const parent = rowById.get(pid)
      if (!parent || !isVisibleForNav(parent)) break
      withAncestors.add(parent.id)
      pid = parent?.parentId ?? null
    }
  }

  const effective = rows.filter((r) => withAncestors.has(r.id) && isVisibleForNav(r))
  return buildTree(effective, null)
}

export async function listMenusForSuperAdmin(ctx: Context, input: RbacMenuListInput) {
  const keyword = input.keyword.trim()

  const where = {
    ...(keyword
      ? {
          OR: [
            { code: { contains: keyword } },
            { name: { contains: keyword } },
            { path: { contains: keyword } },
          ],
        }
      : {}),
    ...(input.status ? { status: input.status } : {}),
    ...(input.menuType ? { menuType: input.menuType } : {}),
  }

  return ctx.prisma.menu.findMany({
    where,
    orderBy: [{ sortOrder: 'asc' }, { code: 'asc' }],
    select: MENU_SELECT,
  })
}

async function assertPermissionCodeExists(ctx: Context, code: string | null | undefined) {
  if (code == null || code === '') return
  const p = await ctx.prisma.permission.findUnique({ where: { code } })
  if (!p) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: `权限编码不存在: ${code}` })
  }
}

async function assertParentValid(
  ctx: Context,
  parentId: string | null,
  currentMenuId: string | null,
) {
  if (!parentId) return
  if (currentMenuId && parentId === currentMenuId) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: '父级不能为自身' })
  }
  const parent = await ctx.prisma.menu.findUnique({
    where: { id: parentId },
    select: { menuType: true },
  })
  if (!parent) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: '父级菜单不存在' })
  }
  if (parent.menuType === 'BUTTON') {
    throw new TRPCError({ code: 'BAD_REQUEST', message: '按钮类型不能作为父级' })
  }
}

async function menuParentWouldCycle(ctx: Context, menuId: string, newParentId: string | null) {
  if (!newParentId) return false
  let cur: string | null = newParentId
  const visited = new Set<string>()
  while (cur) {
    if (cur === menuId) return true
    if (visited.has(cur)) return true
    visited.add(cur)
    const parentRow: { parentId: string | null } | null = await ctx.prisma.menu.findUnique({
      where: { id: cur },
      select: { parentId: true },
    })
    cur = parentRow?.parentId ?? null
  }
  return false
}

export async function createMenuForSuperAdmin(ctx: Context, input: RbacMenuCreateInput) {
  const draft = normalizeByMenuType(normalizeCreateInput(input))
  assertMenuDraft(draft)

  const dup = await ctx.prisma.menu.findUnique({ where: { code: draft.code } })
  if (dup) {
    throw new TRPCError({ code: 'CONFLICT', message: '菜单编码已存在' })
  }
  await assertPermissionCodeExists(ctx, draft.permissionCode)
  await assertParentValid(ctx, draft.parentId, null)

  return ctx.prisma.menu.create({
    data: {
      code: draft.code,
      name: draft.name,
      menuType: draft.menuType,
      path: draft.path,
      component: draft.component,
      query: draft.query,
      icon: draft.icon,
      isFrame: draft.isFrame,
      isCache: draft.isCache,
      visible: draft.visible,
      status: draft.status,
      alwaysShow: draft.alwaysShow,
      parentId: draft.parentId,
      sortOrder: draft.sortOrder,
      permissionCode: draft.permissionCode,
    },
    select: MENU_SELECT,
  })
}

export async function updateMenuForSuperAdmin(ctx: Context, input: RbacMenuUpdateInput) {
  const existing = await ctx.prisma.menu.findUnique({
    where: { id: input.id },
    select: MENU_SELECT,
  })
  if (!existing) {
    throw new TRPCError({ code: 'NOT_FOUND', message: '菜单不存在' })
  }
  if (
    isRbacProtectedMenuCode(existing.code) &&
    input.code !== undefined &&
    input.code !== existing.code
  ) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: '内置导航菜单不可修改编码' })
  }

  const draft = normalizeByMenuType(mergeUpdateInput(existing, input))
  assertMenuDraft(draft)

  if (draft.code !== existing.code) {
    const dup = await ctx.prisma.menu.findUnique({ where: { code: draft.code } })
    if (dup) {
      throw new TRPCError({ code: 'CONFLICT', message: '菜单编码已被占用' })
    }
  }

  await assertPermissionCodeExists(ctx, draft.permissionCode)
  await assertParentValid(ctx, draft.parentId, input.id)

  if (await menuParentWouldCycle(ctx, input.id, draft.parentId)) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: '不能将父级设为自身或子节点（会形成环）',
    })
  }

  return ctx.prisma.menu.update({
    where: { id: input.id },
    data: {
      code: draft.code,
      name: draft.name,
      menuType: draft.menuType,
      path: draft.path,
      component: draft.component,
      query: draft.query,
      icon: draft.icon,
      isFrame: draft.isFrame,
      isCache: draft.isCache,
      visible: draft.visible,
      status: draft.status,
      alwaysShow: draft.alwaysShow,
      parentId: draft.parentId,
      sortOrder: draft.sortOrder,
      permissionCode: draft.permissionCode,
    },
    select: MENU_SELECT,
  })
}

export async function deleteMenuForSuperAdmin(ctx: Context, input: RbacMenuIdInput) {
  const existing = await ctx.prisma.menu.findUnique({
    where: { id: input.id },
    include: { _count: { select: { children: true } } },
  })
  if (!existing) {
    throw new TRPCError({ code: 'NOT_FOUND', message: '菜单不存在' })
  }
  if (isRbacProtectedMenuCode(existing.code)) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: '内置导航菜单不可删除' })
  }
  if (existing._count.children > 0) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: '存在子菜单，请先删除或调整子菜单的父级后再删除',
    })
  }
  await ctx.prisma.menu.delete({ where: { id: input.id } })
  return { ok: true as const }
}
