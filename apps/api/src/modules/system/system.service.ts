import type {
  ConfigCreateInput,
  ConfigIdInput,
  ConfigListInput,
  ConfigUpdateInput,
  DeptCreateInput,
  DeptIdInput,
  DeptListInput,
  DeptUpdateInput,
  DictDataCreateInput,
  DictDataIdInput,
  DictDataListInput,
  DictDataUpdateInput,
  DictTypeCreateInput,
  DictTypeIdInput,
  DictTypeListInput,
  DictTypeUpdateInput,
  NoticeCreateInput,
  NoticeIdInput,
  NoticeListInput,
  NoticeUpdateInput,
  PostCreateInput,
  PostIdInput,
  PostListInput,
  PostUpdateInput,
} from '@repo/shared'
import { TRPCError } from '@trpc/server'
import type { Context } from '../../trpc/context'

const DEPT_SELECT = {
  id: true,
  code: true,
  name: true,
  parentId: true,
  sortOrder: true,
  leader: true,
  mobile: true,
  email: true,
  status: true,
} as const

const POST_SELECT = {
  id: true,
  code: true,
  name: true,
  sortOrder: true,
  status: true,
  remark: true,
} as const

const DICT_TYPE_SELECT = {
  id: true,
  code: true,
  name: true,
  status: true,
  remark: true,
} as const

const DICT_DATA_SELECT = {
  id: true,
  dictTypeCode: true,
  label: true,
  value: true,
  sortOrder: true,
  status: true,
  remark: true,
} as const

const CONFIG_SELECT = {
  id: true,
  key: true,
  name: true,
  value: true,
  builtin: true,
  remark: true,
} as const

const NOTICE_SELECT = {
  id: true,
  title: true,
  type: true,
  status: true,
  content: true,
  publisher: true,
  createdAt: true,
  updatedAt: true,
} as const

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

async function assertDeptParentValid(ctx: Context, parentId: string | null, deptId: string | null) {
  if (!parentId) return
  if (deptId && parentId === deptId) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: '父级不能为自身' })
  }
  const parent = await ctx.prisma.dept.findUnique({
    where: { id: parentId },
    select: { id: true },
  })
  if (!parent) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: '父级部门不存在' })
  }
}

async function deptParentWouldCycle(ctx: Context, deptId: string, newParentId: string | null) {
  if (!newParentId) return false
  let cur: string | null = newParentId
  const visited = new Set<string>()
  while (cur) {
    if (cur === deptId) return true
    if (visited.has(cur)) return true
    visited.add(cur)
    const parentRow: { parentId: string | null } | null = await ctx.prisma.dept.findUnique({
      where: { id: cur },
      select: { parentId: true },
    })
    cur = parentRow?.parentId ?? null
  }
  return false
}

export async function listDepts(ctx: Context, input: DeptListInput) {
  const keyword = input.keyword.trim()
  return ctx.prisma.dept.findMany({
    where: {
      ...(keyword
        ? {
            OR: [
              { code: { contains: keyword } },
              { name: { contains: keyword } },
              { leader: { contains: keyword } },
              { email: { contains: keyword } },
            ],
          }
        : {}),
      ...(input.status ? { status: input.status } : {}),
    },
    orderBy: [{ sortOrder: 'asc' }, { code: 'asc' }],
    select: DEPT_SELECT,
  })
}

export async function createDept(ctx: Context, input: DeptCreateInput) {
  const code = normalizeRequiredString(input.code)
  const name = normalizeRequiredString(input.name)
  const dup = await ctx.prisma.dept.findUnique({ where: { code } })
  if (dup) {
    throw new TRPCError({ code: 'CONFLICT', message: '部门编码已存在' })
  }
  await assertDeptParentValid(ctx, input.parentId ?? null, null)
  return ctx.prisma.dept.create({
    data: {
      code,
      name,
      parentId: input.parentId ?? null,
      sortOrder: input.sortOrder,
      leader: normalizeNullableString(input.leader),
      mobile: normalizeNullableString(input.mobile),
      email: normalizeNullableString(input.email),
      status: input.status,
    },
    select: DEPT_SELECT,
  })
}

export async function updateDept(ctx: Context, input: DeptUpdateInput) {
  const existing = await ctx.prisma.dept.findUnique({
    where: { id: input.id },
    select: DEPT_SELECT,
  })
  if (!existing) {
    throw new TRPCError({ code: 'NOT_FOUND', message: '部门不存在' })
  }
  const code = input.code !== undefined ? normalizeRequiredString(input.code) : existing.code
  const name = input.name !== undefined ? normalizeRequiredString(input.name) : existing.name
  if (code !== existing.code) {
    const dup = await ctx.prisma.dept.findUnique({ where: { code } })
    if (dup) {
      throw new TRPCError({ code: 'CONFLICT', message: '部门编码已被占用' })
    }
  }
  const parentId = input.parentId !== undefined ? input.parentId : existing.parentId
  await assertDeptParentValid(ctx, parentId, input.id)
  if (await deptParentWouldCycle(ctx, input.id, parentId)) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: '父级不能设置为当前部门或其子级' })
  }
  return ctx.prisma.dept.update({
    where: { id: input.id },
    data: {
      code,
      name,
      ...(input.parentId !== undefined ? { parentId: input.parentId } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      ...(input.leader !== undefined ? { leader: normalizeNullableString(input.leader) } : {}),
      ...(input.mobile !== undefined ? { mobile: normalizeNullableString(input.mobile) } : {}),
      ...(input.email !== undefined ? { email: normalizeNullableString(input.email) } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
    },
    select: DEPT_SELECT,
  })
}

export async function deleteDept(ctx: Context, input: DeptIdInput) {
  const existing = await ctx.prisma.dept.findUnique({
    where: { id: input.id },
    include: { _count: { select: { children: true } } },
  })
  if (!existing) {
    throw new TRPCError({ code: 'NOT_FOUND', message: '部门不存在' })
  }
  if (existing._count.children > 0) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: '存在下级部门，无法删除' })
  }
  await ctx.prisma.dept.delete({ where: { id: input.id } })
  return { ok: true as const }
}

export async function listPosts(ctx: Context, input: PostListInput) {
  const keyword = input.keyword.trim()
  return ctx.prisma.post.findMany({
    where: {
      ...(keyword
        ? {
            OR: [{ code: { contains: keyword } }, { name: { contains: keyword } }],
          }
        : {}),
      ...(input.status ? { status: input.status } : {}),
    },
    orderBy: [{ sortOrder: 'asc' }, { code: 'asc' }],
    select: POST_SELECT,
  })
}

export async function createPost(ctx: Context, input: PostCreateInput) {
  const code = normalizeRequiredString(input.code)
  const name = normalizeRequiredString(input.name)
  const dup = await ctx.prisma.post.findUnique({ where: { code } })
  if (dup) {
    throw new TRPCError({ code: 'CONFLICT', message: '岗位编码已存在' })
  }
  return ctx.prisma.post.create({
    data: {
      code,
      name,
      sortOrder: input.sortOrder,
      status: input.status,
      remark: normalizeNullableString(input.remark),
    },
    select: POST_SELECT,
  })
}

export async function updatePost(ctx: Context, input: PostUpdateInput) {
  const existing = await ctx.prisma.post.findUnique({
    where: { id: input.id },
    select: POST_SELECT,
  })
  if (!existing) {
    throw new TRPCError({ code: 'NOT_FOUND', message: '岗位不存在' })
  }
  const code = input.code !== undefined ? normalizeRequiredString(input.code) : existing.code
  const name = input.name !== undefined ? normalizeRequiredString(input.name) : existing.name
  if (code !== existing.code) {
    const dup = await ctx.prisma.post.findUnique({ where: { code } })
    if (dup) {
      throw new TRPCError({ code: 'CONFLICT', message: '岗位编码已被占用' })
    }
  }
  return ctx.prisma.post.update({
    where: { id: input.id },
    data: {
      code,
      name,
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.remark !== undefined ? { remark: normalizeNullableString(input.remark) } : {}),
    },
    select: POST_SELECT,
  })
}

export async function deletePost(ctx: Context, input: PostIdInput) {
  const existing = await ctx.prisma.post.findUnique({
    where: { id: input.id },
    select: { id: true },
  })
  if (!existing) {
    throw new TRPCError({ code: 'NOT_FOUND', message: '岗位不存在' })
  }
  await ctx.prisma.post.delete({ where: { id: input.id } })
  return { ok: true as const }
}

export async function listDictTypes(ctx: Context, input: DictTypeListInput) {
  const keyword = input.keyword.trim()
  return ctx.prisma.dictType.findMany({
    where: {
      ...(keyword
        ? {
            OR: [{ code: { contains: keyword } }, { name: { contains: keyword } }],
          }
        : {}),
      ...(input.status ? { status: input.status } : {}),
    },
    orderBy: [{ code: 'asc' }],
    select: DICT_TYPE_SELECT,
  })
}

export async function createDictType(ctx: Context, input: DictTypeCreateInput) {
  const code = normalizeRequiredString(input.code)
  const name = normalizeRequiredString(input.name)
  const dup = await ctx.prisma.dictType.findUnique({ where: { code } })
  if (dup) {
    throw new TRPCError({ code: 'CONFLICT', message: '字典类型编码已存在' })
  }
  return ctx.prisma.dictType.create({
    data: {
      code,
      name,
      status: input.status,
      remark: normalizeNullableString(input.remark),
    },
    select: DICT_TYPE_SELECT,
  })
}

export async function updateDictType(ctx: Context, input: DictTypeUpdateInput) {
  const existing = await ctx.prisma.dictType.findUnique({
    where: { id: input.id },
    select: DICT_TYPE_SELECT,
  })
  if (!existing) {
    throw new TRPCError({ code: 'NOT_FOUND', message: '字典类型不存在' })
  }
  const code = input.code !== undefined ? normalizeRequiredString(input.code) : existing.code
  const name = input.name !== undefined ? normalizeRequiredString(input.name) : existing.name
  if (code !== existing.code) {
    const dup = await ctx.prisma.dictType.findUnique({ where: { code } })
    if (dup) {
      throw new TRPCError({ code: 'CONFLICT', message: '字典类型编码已被占用' })
    }
  }
  return ctx.prisma.dictType.update({
    where: { id: input.id },
    data: {
      code,
      name,
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.remark !== undefined ? { remark: normalizeNullableString(input.remark) } : {}),
    },
    select: DICT_TYPE_SELECT,
  })
}

export async function deleteDictType(ctx: Context, input: DictTypeIdInput) {
  const existing = await ctx.prisma.dictType.findUnique({
    where: { id: input.id },
    include: { _count: { select: { items: true } } },
  })
  if (!existing) {
    throw new TRPCError({ code: 'NOT_FOUND', message: '字典类型不存在' })
  }
  if (existing._count.items > 0) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: '存在字典数据，无法删除字典类型' })
  }
  await ctx.prisma.dictType.delete({ where: { id: input.id } })
  return { ok: true as const }
}

async function assertDictTypeCodeExists(ctx: Context, dictTypeCode: string) {
  const dictType = await ctx.prisma.dictType.findUnique({
    where: { code: dictTypeCode },
    select: { code: true },
  })
  if (!dictType) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: '字典类型编码不存在' })
  }
}

export async function listDictData(ctx: Context, input: DictDataListInput) {
  const keyword = input.keyword.trim()
  return ctx.prisma.dictData.findMany({
    where: {
      ...(input.dictTypeCode ? { dictTypeCode: input.dictTypeCode } : {}),
      ...(keyword
        ? {
            OR: [{ label: { contains: keyword } }, { value: { contains: keyword } }],
          }
        : {}),
      ...(input.status ? { status: input.status } : {}),
    },
    orderBy: [{ dictTypeCode: 'asc' }, { sortOrder: 'asc' }, { value: 'asc' }],
    select: DICT_DATA_SELECT,
  })
}

export async function createDictData(ctx: Context, input: DictDataCreateInput) {
  const dictTypeCode = normalizeRequiredString(input.dictTypeCode)
  const label = normalizeRequiredString(input.label)
  const value = normalizeRequiredString(input.value)
  await assertDictTypeCodeExists(ctx, dictTypeCode)
  const dup = await ctx.prisma.dictData.findUnique({
    where: { dictTypeCode_value: { dictTypeCode, value } },
    select: { id: true },
  })
  if (dup) {
    throw new TRPCError({ code: 'CONFLICT', message: '字典值已存在' })
  }
  return ctx.prisma.dictData.create({
    data: {
      dictTypeCode,
      label,
      value,
      sortOrder: input.sortOrder,
      status: input.status,
      remark: normalizeNullableString(input.remark),
    },
    select: DICT_DATA_SELECT,
  })
}

export async function updateDictData(ctx: Context, input: DictDataUpdateInput) {
  const existing = await ctx.prisma.dictData.findUnique({
    where: { id: input.id },
    select: DICT_DATA_SELECT,
  })
  if (!existing) {
    throw new TRPCError({ code: 'NOT_FOUND', message: '字典数据不存在' })
  }
  const dictTypeCode =
    input.dictTypeCode !== undefined
      ? normalizeRequiredString(input.dictTypeCode)
      : existing.dictTypeCode
  const label = input.label !== undefined ? normalizeRequiredString(input.label) : existing.label
  const value = input.value !== undefined ? normalizeRequiredString(input.value) : existing.value
  await assertDictTypeCodeExists(ctx, dictTypeCode)
  if (dictTypeCode !== existing.dictTypeCode || value !== existing.value) {
    const dup = await ctx.prisma.dictData.findUnique({
      where: { dictTypeCode_value: { dictTypeCode, value } },
      select: { id: true },
    })
    if (dup && dup.id !== input.id) {
      throw new TRPCError({ code: 'CONFLICT', message: '字典值已被占用' })
    }
  }
  return ctx.prisma.dictData.update({
    where: { id: input.id },
    data: {
      dictTypeCode,
      label,
      value,
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.remark !== undefined ? { remark: normalizeNullableString(input.remark) } : {}),
    },
    select: DICT_DATA_SELECT,
  })
}

export async function deleteDictData(ctx: Context, input: DictDataIdInput) {
  const existing = await ctx.prisma.dictData.findUnique({
    where: { id: input.id },
    select: { id: true },
  })
  if (!existing) {
    throw new TRPCError({ code: 'NOT_FOUND', message: '字典数据不存在' })
  }
  await ctx.prisma.dictData.delete({ where: { id: input.id } })
  return { ok: true as const }
}

export async function listConfigs(ctx: Context, input: ConfigListInput) {
  const keyword = input.keyword.trim()
  return ctx.prisma.sysConfig.findMany({
    where: keyword
      ? {
          OR: [{ key: { contains: keyword } }, { name: { contains: keyword } }],
        }
      : {},
    orderBy: [{ key: 'asc' }],
    select: CONFIG_SELECT,
  })
}

export async function createConfig(ctx: Context, input: ConfigCreateInput) {
  const key = normalizeRequiredString(input.key)
  const name = normalizeRequiredString(input.name)
  const dup = await ctx.prisma.sysConfig.findUnique({ where: { key } })
  if (dup) {
    throw new TRPCError({ code: 'CONFLICT', message: '参数键已存在' })
  }
  return ctx.prisma.sysConfig.create({
    data: {
      key,
      name,
      value: input.value,
      builtin: input.builtin,
      remark: normalizeNullableString(input.remark),
    },
    select: CONFIG_SELECT,
  })
}

export async function updateConfig(ctx: Context, input: ConfigUpdateInput) {
  const existing = await ctx.prisma.sysConfig.findUnique({
    where: { id: input.id },
    select: CONFIG_SELECT,
  })
  if (!existing) {
    throw new TRPCError({ code: 'NOT_FOUND', message: '参数不存在' })
  }
  const key = input.key !== undefined ? normalizeRequiredString(input.key) : existing.key
  const name = input.name !== undefined ? normalizeRequiredString(input.name) : existing.name
  if (key !== existing.key) {
    const dup = await ctx.prisma.sysConfig.findUnique({ where: { key } })
    if (dup) {
      throw new TRPCError({ code: 'CONFLICT', message: '参数键已被占用' })
    }
  }
  return ctx.prisma.sysConfig.update({
    where: { id: input.id },
    data: {
      key,
      name,
      ...(input.value !== undefined ? { value: input.value } : {}),
      ...(input.builtin !== undefined ? { builtin: input.builtin } : {}),
      ...(input.remark !== undefined ? { remark: normalizeNullableString(input.remark) } : {}),
    },
    select: CONFIG_SELECT,
  })
}

export async function deleteConfig(ctx: Context, input: ConfigIdInput) {
  const existing = await ctx.prisma.sysConfig.findUnique({
    where: { id: input.id },
    select: { id: true, builtin: true },
  })
  if (!existing) {
    throw new TRPCError({ code: 'NOT_FOUND', message: '参数不存在' })
  }
  if (existing.builtin) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: '内置参数不可删除' })
  }
  await ctx.prisma.sysConfig.delete({ where: { id: input.id } })
  return { ok: true as const }
}

export async function listNotices(ctx: Context, input: NoticeListInput) {
  const keyword = input.keyword.trim()
  return ctx.prisma.notice.findMany({
    where: {
      ...(keyword
        ? {
            OR: [{ title: { contains: keyword } }, { content: { contains: keyword } }],
          }
        : {}),
      ...(input.type ? { type: input.type } : {}),
      ...(input.status ? { status: input.status } : {}),
    },
    orderBy: [{ createdAt: 'desc' }],
    select: NOTICE_SELECT,
  })
}

export async function createNotice(ctx: Context, input: NoticeCreateInput) {
  return ctx.prisma.notice.create({
    data: {
      title: normalizeRequiredString(input.title),
      type: input.type,
      status: input.status,
      content: normalizeRequiredString(input.content),
      publisher: normalizeNullableString(input.publisher) ?? ctx.user?.email ?? null,
    },
    select: NOTICE_SELECT,
  })
}

export async function updateNotice(ctx: Context, input: NoticeUpdateInput) {
  const existing = await ctx.prisma.notice.findUnique({
    where: { id: input.id },
    select: NOTICE_SELECT,
  })
  if (!existing) {
    throw new TRPCError({ code: 'NOT_FOUND', message: '公告通知不存在' })
  }
  return ctx.prisma.notice.update({
    where: { id: input.id },
    data: {
      ...(input.title !== undefined ? { title: normalizeRequiredString(input.title) } : {}),
      ...(input.type !== undefined ? { type: input.type } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.content !== undefined ? { content: normalizeRequiredString(input.content) } : {}),
      ...(input.publisher !== undefined
        ? { publisher: normalizeNullableString(input.publisher) }
        : {}),
    },
    select: NOTICE_SELECT,
  })
}

export async function deleteNotice(ctx: Context, input: NoticeIdInput) {
  const existing = await ctx.prisma.notice.findUnique({
    where: { id: input.id },
    select: { id: true },
  })
  if (!existing) {
    throw new TRPCError({ code: 'NOT_FOUND', message: '公告通知不存在' })
  }
  await ctx.prisma.notice.delete({ where: { id: input.id } })
  return { ok: true as const }
}
