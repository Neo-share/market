'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { trpc } from '@/lib/trpc/shared'
import { ROUTES, isRbacProtectedMenuCode } from '@repo/shared'
import type { AppRouter } from '@repo/trpc'
import type { inferRouterOutputs } from '@trpc/server'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'

type MenuRow = inferRouterOutputs<AppRouter>['rbac']['listMenus'][number]
type MenuType = MenuRow['menuType']
type MenuStatus = MenuRow['status']
type FilterStatus = MenuStatus | 'ALL'
type FilterMenuType = MenuType | 'ALL'

type MenuNode = MenuRow & { children: MenuNode[] }
type FlatNode = {
  row: MenuRow
  depth: number
  hasChildren: boolean
}

type MenuFormState = {
  code: string
  name: string
  menuType: MenuType
  path: string
  component: string
  query: string
  icon: string
  sortOrder: string
  parentId: string
  permissionCode: string
  isFrame: boolean
  isCache: boolean
  visible: boolean
  status: MenuStatus
  alwaysShow: boolean
}

const MENU_TYPE_LABEL: Record<MenuType, string> = {
  DIRECTORY: '目录',
  MENU: '菜单',
  BUTTON: '按钮',
}

const MENU_STATUS_LABEL: Record<MenuStatus, string> = {
  ACTIVE: '启用',
  DISABLED: '停用',
}

const DEFAULT_FILTERS: {
  keyword: string
  status: FilterStatus
  menuType: FilterMenuType
} = {
  keyword: '',
  status: 'ALL',
  menuType: 'ALL',
}

const DEFAULT_MENU_FORM: MenuFormState = {
  code: '',
  name: '',
  menuType: 'MENU',
  path: '',
  component: '',
  query: '',
  icon: '',
  sortOrder: '0',
  parentId: '',
  permissionCode: '',
  isFrame: false,
  isCache: false,
  visible: true,
  status: 'ACTIVE',
  alwaysShow: false,
}

function toNullable(v: string): string | null {
  const trimmed = v.trim()
  return trimmed.length > 0 ? trimmed : null
}

function formFromRow(row: MenuRow): MenuFormState {
  return {
    code: row.code,
    name: row.name,
    menuType: row.menuType,
    path: row.path ?? '',
    component: row.component ?? '',
    query: row.query ?? '',
    icon: row.icon ?? '',
    sortOrder: String(row.sortOrder),
    parentId: row.parentId ?? '',
    permissionCode: row.permissionCode ?? '',
    isFrame: row.isFrame,
    isCache: row.isCache,
    visible: row.visible,
    status: row.status,
    alwaysShow: row.alwaysShow,
  }
}

function buildTree(rows: MenuRow[]): MenuNode[] {
  const byParent = new Map<string | null, MenuRow[]>()
  for (const row of rows) {
    const key = row.parentId ?? null
    const list = byParent.get(key)
    if (list) {
      list.push(row)
    } else {
      byParent.set(key, [row])
    }
  }

  const sortRows = (list: MenuRow[]) =>
    [...list].sort((a, b) => a.sortOrder - b.sortOrder || a.code.localeCompare(b.code))

  const walk = (parentId: string | null): MenuNode[] => {
    const siblings = sortRows(byParent.get(parentId) ?? [])
    return siblings.map((row) => ({ ...row, children: walk(row.id) }))
  }

  return walk(null)
}

function flattenTree(nodes: MenuNode[], depth = 0): FlatNode[] {
  const out: FlatNode[] = []
  for (const node of nodes) {
    out.push({
      row: node,
      depth,
      hasChildren: node.children.length > 0,
    })
    out.push(...flattenTree(node.children, depth + 1))
  }
  return out
}

function validateMenuForm(form: MenuFormState): number | null {
  if (form.code.trim() === '') {
    toast.error('编码不能为空')
    return null
  }
  if (form.name.trim() === '') {
    toast.error('名称不能为空')
    return null
  }
  if (form.menuType === 'MENU' && form.path.trim() === '') {
    toast.error('菜单类型必须填写路由地址')
    return null
  }
  if (form.menuType === 'BUTTON' && form.permissionCode.trim() === '') {
    toast.error('按钮类型必须绑定权限编码')
    return null
  }
  const sortOrder = Number.parseInt(form.sortOrder, 10)
  if (Number.isNaN(sortOrder)) {
    toast.error('排序须为整数')
    return null
  }
  return sortOrder
}

function typeBadgeClass(menuType: MenuType): string {
  if (menuType === 'DIRECTORY') return 'bg-slate-100 text-slate-700'
  if (menuType === 'MENU') return 'bg-blue-100 text-blue-700'
  return 'bg-purple-100 text-purple-700'
}

function statusBadgeClass(status: MenuStatus): string {
  if (status === 'ACTIVE') return 'bg-emerald-100 text-emerald-700'
  return 'bg-rose-100 text-rose-700'
}

export default function AdminRbacMenusPage() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [appliedFilters, setAppliedFilters] = useState(DEFAULT_FILTERS)

  const menusQ = trpc.rbac.listMenus.useQuery({
    keyword: appliedFilters.keyword.trim(),
    status: appliedFilters.status === 'ALL' ? null : appliedFilters.status,
    menuType: appliedFilters.menuType === 'ALL' ? null : appliedFilters.menuType,
  })
  const permsQ = trpc.rbac.listPermissions.useQuery()
  const createMut = trpc.rbac.createMenu.useMutation()
  const updateMut = trpc.rbac.updateMenu.useMutation()
  const deleteMut = trpc.rbac.deleteMenu.useMutation()

  const [createForm, setCreateForm] = useState<MenuFormState>(DEFAULT_MENU_FORM)
  const [editing, setEditing] = useState<MenuRow | null>(null)
  const [editForm, setEditForm] = useState<MenuFormState>(DEFAULT_MENU_FORM)

  const [deleteTarget, setDeleteTarget] = useState<MenuRow | null>(null)
  const [expandedAll, setExpandedAll] = useState(true)

  const treeRows = useMemo(() => buildTree(menusQ.data ?? []), [menusQ.data])
  const flattenedRows = useMemo(() => flattenTree(treeRows), [treeRows])
  const collapsedRows = useMemo(
    () => flattenedRows.filter((item) => item.depth <= 1 || !item.hasChildren),
    [flattenedRows],
  )
  const rowsToRender = expandedAll ? flattenedRows : collapsedRows

  const parentOptions = useMemo(
    () => (menusQ.data ?? []).filter((row) => row.menuType !== 'BUTTON'),
    [menusQ.data],
  )

  const startEdit = (menu: MenuRow) => {
    setEditing(menu)
    setEditForm(formFromRow(menu))
  }

  const startCreateChild = (menu: MenuRow) => {
    setCreateForm((prev) => ({
      ...prev,
      parentId: menu.id,
      menuType: 'MENU',
      status: 'ACTIVE',
      visible: true,
    }))
  }

  const onCreate = () => {
    const sortOrder = validateMenuForm(createForm)
    if (sortOrder == null) return
    createMut.mutate(
      {
        code: createForm.code.trim(),
        name: createForm.name.trim(),
        menuType: createForm.menuType,
        path: toNullable(createForm.path),
        component: toNullable(createForm.component),
        query: toNullable(createForm.query),
        icon: toNullable(createForm.icon),
        sortOrder,
        parentId: createForm.parentId === '' ? null : createForm.parentId,
        permissionCode: createForm.permissionCode === '' ? null : createForm.permissionCode,
        isFrame: createForm.isFrame,
        isCache: createForm.isCache,
        visible: createForm.visible,
        status: createForm.status,
        alwaysShow: createForm.alwaysShow,
      },
      {
        onSuccess: () => {
          toast.success('菜单已创建')
          setCreateForm(DEFAULT_MENU_FORM)
          void menusQ.refetch()
        },
        onError: (e) => toast.error(e.message || '创建失败'),
      },
    )
  }

  const onSaveEdit = () => {
    if (!editing) return
    const sortOrder = validateMenuForm(editForm)
    if (sortOrder == null) return
    updateMut.mutate(
      {
        id: editing.id,
        code: editForm.code.trim(),
        name: editForm.name.trim(),
        menuType: editForm.menuType,
        path: toNullable(editForm.path),
        component: toNullable(editForm.component),
        query: toNullable(editForm.query),
        icon: toNullable(editForm.icon),
        sortOrder,
        parentId: editForm.parentId === '' ? null : editForm.parentId,
        permissionCode: editForm.permissionCode === '' ? null : editForm.permissionCode,
        isFrame: editForm.isFrame,
        isCache: editForm.isCache,
        visible: editForm.visible,
        status: editForm.status,
        alwaysShow: editForm.alwaysShow,
      },
      {
        onSuccess: () => {
          toast.success('菜单已更新')
          setEditing(null)
          void menusQ.refetch()
        },
        onError: (e) => toast.error(e.message || '更新失败'),
      },
    )
  }

  const onConfirmDelete = () => {
    if (!deleteTarget) return
    deleteMut.mutate(
      { id: deleteTarget.id },
      {
        onSuccess: () => {
          toast.success('已删除')
          setDeleteTarget(null)
          void menusQ.refetch()
        },
        onError: (e) => toast.error(e.message || '删除失败'),
      },
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">菜单维护</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            参考若依模型：支持目录/菜单/按钮、显隐状态、外链缓存、组件与路由信息。
          </p>
        </div>
        <a href={ROUTES.adminRbac} className="text-sm font-medium underline underline-offset-4">
          返回权限总览
        </a>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>查询菜单</CardTitle>
          <CardDescription>按关键字、状态、菜单类型筛选</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="m-filter-keyword">
                关键字
              </label>
              <Input
                id="m-filter-keyword"
                value={filters.keyword}
                onChange={(ev) =>
                  setFilters((prev) => ({
                    ...prev,
                    keyword: ev.target.value,
                  }))
                }
                placeholder="支持编码、名称、路径"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="m-filter-status">
                状态
              </label>
              <select
                id="m-filter-status"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={filters.status}
                onChange={(ev) =>
                  setFilters((prev) => ({
                    ...prev,
                    status: ev.target.value as FilterStatus,
                  }))
                }
              >
                <option value="ALL">全部</option>
                <option value="ACTIVE">启用</option>
                <option value="DISABLED">停用</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="m-filter-type">
                菜单类型
              </label>
              <select
                id="m-filter-type"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={filters.menuType}
                onChange={(ev) =>
                  setFilters((prev) => ({
                    ...prev,
                    menuType: ev.target.value as FilterMenuType,
                  }))
                }
              >
                <option value="ALL">全部</option>
                <option value="DIRECTORY">目录</option>
                <option value="MENU">菜单</option>
                <option value="BUTTON">按钮</option>
              </select>
            </div>
          </div>
          <div className="flex flex-wrap space-x-3">
            <Button type="button" onClick={() => setAppliedFilters(filters)}>
              查询
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setFilters(DEFAULT_FILTERS)
                setAppliedFilters(DEFAULT_FILTERS)
              }}
            >
              重置
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>新建菜单</CardTitle>
          <CardDescription>编码唯一；按钮类型需绑定权限；外链需使用完整 URL</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="m-c-code">
                编码
              </label>
              <Input
                id="m-c-code"
                value={createForm.code}
                onChange={(ev) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    code: ev.target.value,
                  }))
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="m-c-name">
                标题
              </label>
              <Input
                id="m-c-name"
                value={createForm.name}
                onChange={(ev) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    name: ev.target.value,
                  }))
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="m-c-type">
                菜单类型
              </label>
              <select
                id="m-c-type"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={createForm.menuType}
                onChange={(ev) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    menuType: ev.target.value as MenuType,
                  }))
                }
              >
                <option value="DIRECTORY">目录</option>
                <option value="MENU">菜单</option>
                <option value="BUTTON">按钮</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="m-c-path">
                路径
              </label>
              <Input
                id="m-c-path"
                value={createForm.path}
                onChange={(ev) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    path: ev.target.value,
                  }))
                }
                placeholder={
                  createForm.menuType === 'BUTTON' ? '按钮类型将自动清空' : '/admin/users'
                }
                disabled={createForm.menuType === 'BUTTON'}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="m-c-component">
                组件
              </label>
              <Input
                id="m-c-component"
                value={createForm.component}
                onChange={(ev) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    component: ev.target.value,
                  }))
                }
                placeholder="admin/users/index"
                disabled={createForm.menuType === 'BUTTON'}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="m-c-query">
                路由参数
              </label>
              <Input
                id="m-c-query"
                value={createForm.query}
                onChange={(ev) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    query: ev.target.value,
                  }))
                }
                placeholder="id=1"
                disabled={createForm.menuType === 'BUTTON'}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="m-c-icon">
                图标
              </label>
              <Input
                id="m-c-icon"
                value={createForm.icon}
                onChange={(ev) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    icon: ev.target.value,
                  }))
                }
                placeholder="users"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="m-c-sort">
                排序
              </label>
              <Input
                id="m-c-sort"
                value={createForm.sortOrder}
                onChange={(ev) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    sortOrder: ev.target.value,
                  }))
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="m-c-parent">
                父级
              </label>
              <select
                id="m-c-parent"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={createForm.parentId}
                onChange={(ev) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    parentId: ev.target.value,
                  }))
                }
              >
                <option value="">（顶级）</option>
                {parentOptions.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="m-c-perm">
                所需权限码
              </label>
              <select
                id="m-c-perm"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={createForm.permissionCode}
                onChange={(ev) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    permissionCode: ev.target.value,
                  }))
                }
              >
                <option value="">（无，仅登录）</option>
                {(permsQ.data ?? []).map((p) => (
                  <option key={p.id} value={p.code}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="m-c-status">
                状态
              </label>
              <select
                id="m-c-status"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={createForm.status}
                onChange={(ev) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    status: ev.target.value as MenuStatus,
                  }))
                }
              >
                <option value="ACTIVE">启用</option>
                <option value="DISABLED">停用</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center space-x-6 text-sm">
            <label className="inline-flex cursor-pointer items-center">
              <input
                type="checkbox"
                className="mr-2 h-4 w-4"
                checked={createForm.visible}
                onChange={(ev) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    visible: ev.target.checked,
                  }))
                }
              />
              可见
            </label>
            <label className="inline-flex cursor-pointer items-center">
              <input
                type="checkbox"
                className="mr-2 h-4 w-4"
                checked={createForm.isFrame}
                onChange={(ev) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    isFrame: ev.target.checked,
                  }))
                }
                disabled={createForm.menuType === 'BUTTON'}
              />
              外链
            </label>
            <label className="inline-flex cursor-pointer items-center">
              <input
                type="checkbox"
                className="mr-2 h-4 w-4"
                checked={createForm.isCache}
                onChange={(ev) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    isCache: ev.target.checked,
                  }))
                }
                disabled={createForm.menuType === 'BUTTON'}
              />
              缓存
            </label>
            <label className="inline-flex cursor-pointer items-center">
              <input
                type="checkbox"
                className="mr-2 h-4 w-4"
                checked={createForm.alwaysShow}
                onChange={(ev) =>
                  setCreateForm((prev) => ({
                    ...prev,
                    alwaysShow: ev.target.checked,
                  }))
                }
                disabled={createForm.menuType === 'BUTTON'}
              />
              总是显示
            </label>
          </div>

          <div className="flex flex-wrap space-x-3">
            <Button type="button" onClick={onCreate} disabled={createMut.isPending}>
              {createMut.isPending ? '提交中…' : '创建'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCreateForm(DEFAULT_MENU_FORM)}
            >
              重置表单
            </Button>
          </div>
        </CardContent>
      </Card>

      {editing && (
        <Card>
          <CardHeader>
            <CardTitle>编辑：{editing.code}</CardTitle>
            <CardDescription>内置保护菜单禁止改编码；其余字段可维护</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-sm font-medium" htmlFor="m-e-code">
                  编码
                </label>
                <Input
                  id="m-e-code"
                  value={editForm.code}
                  onChange={(ev) =>
                    setEditForm((prev) => ({
                      ...prev,
                      code: ev.target.value,
                    }))
                  }
                  disabled={isRbacProtectedMenuCode(editing.code)}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium" htmlFor="m-e-name">
                  标题
                </label>
                <Input
                  id="m-e-name"
                  value={editForm.name}
                  onChange={(ev) =>
                    setEditForm((prev) => ({
                      ...prev,
                      name: ev.target.value,
                    }))
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium" htmlFor="m-e-type">
                  菜单类型
                </label>
                <select
                  id="m-e-type"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={editForm.menuType}
                  onChange={(ev) =>
                    setEditForm((prev) => ({
                      ...prev,
                      menuType: ev.target.value as MenuType,
                    }))
                  }
                >
                  <option value="DIRECTORY">目录</option>
                  <option value="MENU">菜单</option>
                  <option value="BUTTON">按钮</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium" htmlFor="m-e-path">
                  路径
                </label>
                <Input
                  id="m-e-path"
                  value={editForm.path}
                  onChange={(ev) =>
                    setEditForm((prev) => ({
                      ...prev,
                      path: ev.target.value,
                    }))
                  }
                  disabled={editForm.menuType === 'BUTTON'}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium" htmlFor="m-e-component">
                  组件
                </label>
                <Input
                  id="m-e-component"
                  value={editForm.component}
                  onChange={(ev) =>
                    setEditForm((prev) => ({
                      ...prev,
                      component: ev.target.value,
                    }))
                  }
                  disabled={editForm.menuType === 'BUTTON'}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium" htmlFor="m-e-query">
                  路由参数
                </label>
                <Input
                  id="m-e-query"
                  value={editForm.query}
                  onChange={(ev) =>
                    setEditForm((prev) => ({
                      ...prev,
                      query: ev.target.value,
                    }))
                  }
                  disabled={editForm.menuType === 'BUTTON'}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium" htmlFor="m-e-icon">
                  图标
                </label>
                <Input
                  id="m-e-icon"
                  value={editForm.icon}
                  onChange={(ev) =>
                    setEditForm((prev) => ({
                      ...prev,
                      icon: ev.target.value,
                    }))
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium" htmlFor="m-e-sort">
                  排序
                </label>
                <Input
                  id="m-e-sort"
                  value={editForm.sortOrder}
                  onChange={(ev) =>
                    setEditForm((prev) => ({
                      ...prev,
                      sortOrder: ev.target.value,
                    }))
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium" htmlFor="m-e-parent">
                  父级
                </label>
                <select
                  id="m-e-parent"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={editForm.parentId}
                  onChange={(ev) =>
                    setEditForm((prev) => ({
                      ...prev,
                      parentId: ev.target.value,
                    }))
                  }
                >
                  <option value="">（顶级）</option>
                  {parentOptions
                    .filter((m) => m.id !== editing.id)
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.code})
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium" htmlFor="m-e-perm">
                  所需权限码
                </label>
                <select
                  id="m-e-perm"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={editForm.permissionCode}
                  onChange={(ev) =>
                    setEditForm((prev) => ({
                      ...prev,
                      permissionCode: ev.target.value,
                    }))
                  }
                >
                  <option value="">（无，仅登录）</option>
                  {(permsQ.data ?? []).map((p) => (
                    <option key={p.id} value={p.code}>
                      {p.code} — {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium" htmlFor="m-e-status">
                  状态
                </label>
                <select
                  id="m-e-status"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={editForm.status}
                  onChange={(ev) =>
                    setEditForm((prev) => ({
                      ...prev,
                      status: ev.target.value as MenuStatus,
                    }))
                  }
                >
                  <option value="ACTIVE">启用</option>
                  <option value="DISABLED">停用</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center space-x-6 text-sm">
              <label className="inline-flex cursor-pointer items-center">
                <input
                  type="checkbox"
                  className="mr-2 h-4 w-4"
                  checked={editForm.visible}
                  onChange={(ev) =>
                    setEditForm((prev) => ({
                      ...prev,
                      visible: ev.target.checked,
                    }))
                  }
                />
                可见
              </label>
              <label className="inline-flex cursor-pointer items-center">
                <input
                  type="checkbox"
                  className="mr-2 h-4 w-4"
                  checked={editForm.isFrame}
                  onChange={(ev) =>
                    setEditForm((prev) => ({
                      ...prev,
                      isFrame: ev.target.checked,
                    }))
                  }
                  disabled={editForm.menuType === 'BUTTON'}
                />
                外链
              </label>
              <label className="inline-flex cursor-pointer items-center">
                <input
                  type="checkbox"
                  className="mr-2 h-4 w-4"
                  checked={editForm.isCache}
                  onChange={(ev) =>
                    setEditForm((prev) => ({
                      ...prev,
                      isCache: ev.target.checked,
                    }))
                  }
                  disabled={editForm.menuType === 'BUTTON'}
                />
                缓存
              </label>
              <label className="inline-flex cursor-pointer items-center">
                <input
                  type="checkbox"
                  className="mr-2 h-4 w-4"
                  checked={editForm.alwaysShow}
                  onChange={(ev) =>
                    setEditForm((prev) => ({
                      ...prev,
                      alwaysShow: ev.target.checked,
                    }))
                  }
                  disabled={editForm.menuType === 'BUTTON'}
                />
                总是显示
              </label>
            </div>

            <div className="flex flex-wrap space-x-3">
              <Button type="button" onClick={onSaveEdit} disabled={updateMut.isPending}>
                {updateMut.isPending ? '保存中…' : '保存'}
              </Button>
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                取消
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>菜单列表</CardTitle>
          <CardDescription>
            树形展示菜单结构；已内置若依核心字段（类型/状态/显隐/组件/外链缓存）
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-3 flex flex-wrap items-center justify-between">
            <p className="text-xs text-muted-foreground">
              共 {flattenedRows.length} 项（当前展示 {rowsToRender.length} 项）
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setExpandedAll((prev) => !prev)}
            >
              {expandedAll ? '简化视图' : '展开全部'}
            </Button>
          </div>
          {menusQ.isLoading && <p className="text-muted-foreground">加载中…</p>}
          {menusQ.error && <p className="text-destructive">{menusQ.error.message}</p>}
          {menusQ.data && rowsToRender.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1220px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="pb-2 pr-4 font-medium">编码</th>
                    <th className="pb-2 pr-4 font-medium">标题</th>
                    <th className="pb-2 pr-4 font-medium">类型</th>
                    <th className="pb-2 pr-4 font-medium">路径</th>
                    <th className="pb-2 pr-4 font-medium">组件</th>
                    <th className="pb-2 pr-4 font-medium">排序</th>
                    <th className="pb-2 pr-4 font-medium">权限码</th>
                    <th className="pb-2 pr-4 font-medium">可见</th>
                    <th className="pb-2 pr-4 font-medium">状态</th>
                    <th className="pb-2 font-medium">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {rowsToRender.map((item) => (
                    <tr key={item.row.id} className="border-b border-border last:border-0">
                      <td className="py-2 pr-4 font-mono text-xs">{item.row.code}</td>
                      <td className="py-2 pr-4">
                        <span
                          style={{ paddingLeft: `${item.depth * 16}px` }}
                          className="inline-block"
                        >
                          {item.depth > 0 ? '└ ' : ''}
                          {item.row.name}
                        </span>
                      </td>
                      <td className="py-2 pr-4">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs ${typeBadgeClass(item.row.menuType)}`}
                        >
                          {MENU_TYPE_LABEL[item.row.menuType]}
                        </span>
                      </td>
                      <td className="py-2 pr-4 font-mono text-xs">{item.row.path ?? '—'}</td>
                      <td className="py-2 pr-4 font-mono text-xs">{item.row.component ?? '—'}</td>
                      <td className="py-2 pr-4">{item.row.sortOrder}</td>
                      <td className="py-2 pr-4 font-mono text-xs">
                        {item.row.permissionCode ?? '—'}
                      </td>
                      <td className="py-2 pr-4">{item.row.visible ? '显示' : '隐藏'}</td>
                      <td className="py-2 pr-4">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs ${statusBadgeClass(item.row.status)}`}
                        >
                          {MENU_STATUS_LABEL[item.row.status]}
                        </span>
                      </td>
                      <td className="py-2">
                        <div className="flex flex-wrap space-x-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => startEdit(item.row)}
                          >
                            编辑
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={item.row.menuType === 'BUTTON'}
                            onClick={() => startCreateChild(item.row)}
                          >
                            新增下级
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isRbacProtectedMenuCode(item.row.code)}
                            onClick={() => setDeleteTarget(item.row)}
                          >
                            删除
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {menusQ.data && rowsToRender.length === 0 && (
            <p className="text-sm text-muted-foreground">暂无匹配菜单</p>
          )}
        </CardContent>
      </Card>

      {deleteTarget != null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="rounded-lg bg-white p-6 shadow-lg">
            <h3 className="mb-2 font-semibold">删除菜单</h3>
            <p className="mb-4 text-sm text-muted-foreground">
              确定删除「{deleteTarget.name}」({deleteTarget.code})？此操作不可恢复。
            </p>
            <div className="flex space-x-3">
              <Button
                type="button"
                variant="destructive"
                onClick={onConfirmDelete}
                disabled={deleteMut.isPending}
              >
                {deleteMut.isPending ? '删除中…' : '删除'}
              </Button>
              <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
                取消
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
