'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { trpc } from '@/lib/trpc/shared'
import { ROUTES } from '@repo/shared'
import type { AppRouter } from '@repo/trpc'
import type { inferRouterOutputs } from '@trpc/server'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'

type DeptRow = inferRouterOutputs<AppRouter>['system']['listDepts'][number]
type DeptStatus = DeptRow['status']
type FilterStatus = DeptStatus | 'ALL'

type DeptFormState = {
  code: string
  name: string
  parentId: string
  sortOrder: string
  leader: string
  mobile: string
  email: string
  status: DeptStatus
}

const DEFAULT_FILTERS = {
  keyword: '',
  status: 'ALL' as FilterStatus,
}

const DEFAULT_DEPT_FORM: DeptFormState = {
  code: '',
  name: '',
  parentId: '',
  sortOrder: '0',
  leader: '',
  mobile: '',
  email: '',
  status: 'ACTIVE',
}

function toNullable(v: string): string | null {
  const t = v.trim()
  return t.length > 0 ? t : null
}

function formFromRow(row: DeptRow): DeptFormState {
  return {
    code: row.code,
    name: row.name,
    parentId: row.parentId ?? '',
    sortOrder: String(row.sortOrder),
    leader: row.leader ?? '',
    mobile: row.mobile ?? '',
    email: row.email ?? '',
    status: row.status,
  }
}

function validateForm(form: DeptFormState): number | null {
  if (form.code.trim() === '') {
    toast.error('部门编码不能为空')
    return null
  }
  if (form.name.trim() === '') {
    toast.error('部门名称不能为空')
    return null
  }
  const sortOrder = Number.parseInt(form.sortOrder, 10)
  if (Number.isNaN(sortOrder)) {
    toast.error('排序必须是整数')
    return null
  }
  return sortOrder
}

export default function AdminSystemDeptsPage() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [appliedFilters, setAppliedFilters] = useState(DEFAULT_FILTERS)
  const [createForm, setCreateForm] = useState<DeptFormState>(DEFAULT_DEPT_FORM)
  const [editing, setEditing] = useState<DeptRow | null>(null)
  const [editForm, setEditForm] = useState<DeptFormState>(DEFAULT_DEPT_FORM)
  const [deleteTarget, setDeleteTarget] = useState<DeptRow | null>(null)

  const listQ = trpc.system.listDepts.useQuery({
    keyword: appliedFilters.keyword.trim(),
    status: appliedFilters.status === 'ALL' ? null : appliedFilters.status,
  })
  const createMut = trpc.system.createDept.useMutation()
  const updateMut = trpc.system.updateDept.useMutation()
  const deleteMut = trpc.system.deleteDept.useMutation()

  const parentOptions = useMemo(() => listQ.data ?? [], [listQ.data])

  const onCreate = () => {
    const sortOrder = validateForm(createForm)
    if (sortOrder == null) return
    createMut.mutate(
      {
        code: createForm.code.trim(),
        name: createForm.name.trim(),
        parentId: createForm.parentId === '' ? null : createForm.parentId,
        sortOrder,
        leader: toNullable(createForm.leader),
        mobile: toNullable(createForm.mobile),
        email: toNullable(createForm.email),
        status: createForm.status,
      },
      {
        onSuccess: () => {
          toast.success('部门已创建')
          setCreateForm(DEFAULT_DEPT_FORM)
          void listQ.refetch()
        },
        onError: (err) => toast.error(err.message || '创建失败'),
      },
    )
  }

  const onStartEdit = (row: DeptRow) => {
    setEditing(row)
    setEditForm(formFromRow(row))
  }

  const onSaveEdit = () => {
    if (!editing) return
    const sortOrder = validateForm(editForm)
    if (sortOrder == null) return
    updateMut.mutate(
      {
        id: editing.id,
        code: editForm.code.trim(),
        name: editForm.name.trim(),
        parentId: editForm.parentId === '' ? null : editForm.parentId,
        sortOrder,
        leader: toNullable(editForm.leader),
        mobile: toNullable(editForm.mobile),
        email: toNullable(editForm.email),
        status: editForm.status,
      },
      {
        onSuccess: () => {
          toast.success('部门已更新')
          setEditing(null)
          void listQ.refetch()
        },
        onError: (err) => toast.error(err.message || '更新失败'),
      },
    )
  }

  const onConfirmDelete = () => {
    if (!deleteTarget) return
    deleteMut.mutate(
      { id: deleteTarget.id },
      {
        onSuccess: () => {
          toast.success('部门已删除')
          setDeleteTarget(null)
          void listQ.refetch()
        },
        onError: (err) => toast.error(err.message || '删除失败'),
      },
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">部门管理</h1>
          <p className="mt-1 text-sm text-muted-foreground">维护组织部门树、联系人与启停状态。</p>
        </div>
        <div className="flex flex-col items-end space-y-2 sm:flex-row sm:items-center sm:space-x-4 sm:space-y-0">
          <a
            href={ROUTES.adminSystemPosts}
            className="text-sm font-medium underline underline-offset-4"
          >
            岗位管理
          </a>
          <a href={ROUTES.admin} className="text-sm font-medium underline underline-offset-4">
            返回工作台
          </a>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>筛选</CardTitle>
          <CardDescription>按关键字和状态筛选部门</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="dept-filter-keyword">
                关键字
              </label>
              <Input
                id="dept-filter-keyword"
                value={filters.keyword}
                onChange={(ev) => setFilters((prev) => ({ ...prev, keyword: ev.target.value }))}
                placeholder="编码、名称、负责人、邮箱"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium" htmlFor="dept-filter-status">
                状态
              </label>
              <select
                id="dept-filter-status"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={filters.status}
                onChange={(ev) =>
                  setFilters((prev) => ({ ...prev, status: ev.target.value as FilterStatus }))
                }
              >
                <option value="ALL">全部</option>
                <option value="ACTIVE">启用</option>
                <option value="DISABLED">停用</option>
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
          <CardTitle>新建部门</CardTitle>
          <CardDescription>部门编码全局唯一，支持选择父部门形成树结构。</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-sm font-medium">编码</label>
              <Input
                value={createForm.code}
                onChange={(ev) => setCreateForm((prev) => ({ ...prev, code: ev.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">名称</label>
              <Input
                value={createForm.name}
                onChange={(ev) => setCreateForm((prev) => ({ ...prev, name: ev.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">父部门</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={createForm.parentId}
                onChange={(ev) => setCreateForm((prev) => ({ ...prev, parentId: ev.target.value }))}
              >
                <option value="">（顶级）</option>
                {parentOptions.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name} ({dept.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">排序</label>
              <Input
                value={createForm.sortOrder}
                onChange={(ev) =>
                  setCreateForm((prev) => ({ ...prev, sortOrder: ev.target.value }))
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">负责人</label>
              <Input
                value={createForm.leader}
                onChange={(ev) => setCreateForm((prev) => ({ ...prev, leader: ev.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">联系电话</label>
              <Input
                value={createForm.mobile}
                onChange={(ev) => setCreateForm((prev) => ({ ...prev, mobile: ev.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">邮箱</label>
              <Input
                value={createForm.email}
                onChange={(ev) => setCreateForm((prev) => ({ ...prev, email: ev.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">状态</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={createForm.status}
                onChange={(ev) =>
                  setCreateForm((prev) => ({ ...prev, status: ev.target.value as DeptStatus }))
                }
              >
                <option value="ACTIVE">启用</option>
                <option value="DISABLED">停用</option>
              </select>
            </div>
          </div>
          <div className="flex flex-wrap space-x-3">
            <Button type="button" disabled={createMut.isPending} onClick={onCreate}>
              {createMut.isPending ? '提交中…' : '创建'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCreateForm(DEFAULT_DEPT_FORM)}
            >
              重置
            </Button>
          </div>
        </CardContent>
      </Card>

      {editing ? (
        <Card>
          <CardHeader>
            <CardTitle>编辑部门：{editing.name}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-sm font-medium">编码</label>
                <Input
                  value={editForm.code}
                  onChange={(ev) => setEditForm((prev) => ({ ...prev, code: ev.target.value }))}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">名称</label>
                <Input
                  value={editForm.name}
                  onChange={(ev) => setEditForm((prev) => ({ ...prev, name: ev.target.value }))}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">父部门</label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={editForm.parentId}
                  onChange={(ev) => setEditForm((prev) => ({ ...prev, parentId: ev.target.value }))}
                >
                  <option value="">（顶级）</option>
                  {parentOptions
                    .filter((dept) => dept.id !== editing.id)
                    .map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name} ({dept.code})
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">排序</label>
                <Input
                  value={editForm.sortOrder}
                  onChange={(ev) =>
                    setEditForm((prev) => ({ ...prev, sortOrder: ev.target.value }))
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">负责人</label>
                <Input
                  value={editForm.leader}
                  onChange={(ev) => setEditForm((prev) => ({ ...prev, leader: ev.target.value }))}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">联系电话</label>
                <Input
                  value={editForm.mobile}
                  onChange={(ev) => setEditForm((prev) => ({ ...prev, mobile: ev.target.value }))}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">邮箱</label>
                <Input
                  value={editForm.email}
                  onChange={(ev) => setEditForm((prev) => ({ ...prev, email: ev.target.value }))}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">状态</label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={editForm.status}
                  onChange={(ev) =>
                    setEditForm((prev) => ({ ...prev, status: ev.target.value as DeptStatus }))
                  }
                >
                  <option value="ACTIVE">启用</option>
                  <option value="DISABLED">停用</option>
                </select>
              </div>
            </div>
            <div className="flex flex-wrap space-x-3">
              <Button type="button" disabled={updateMut.isPending} onClick={onSaveEdit}>
                {updateMut.isPending ? '保存中…' : '保存'}
              </Button>
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                取消
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>部门列表</CardTitle>
          <CardDescription>支持维护状态、联系人与层级关系</CardDescription>
        </CardHeader>
        <CardContent>
          {listQ.isLoading ? <p className="text-muted-foreground">加载中…</p> : null}
          {listQ.error ? <p className="text-destructive">{listQ.error.message}</p> : null}
          {listQ.data ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="pb-2 pr-4 font-medium">编码</th>
                    <th className="pb-2 pr-4 font-medium">名称</th>
                    <th className="pb-2 pr-4 font-medium">父级</th>
                    <th className="pb-2 pr-4 font-medium">负责人</th>
                    <th className="pb-2 pr-4 font-medium">电话</th>
                    <th className="pb-2 pr-4 font-medium">邮箱</th>
                    <th className="pb-2 pr-4 font-medium">排序</th>
                    <th className="pb-2 pr-4 font-medium">状态</th>
                    <th className="pb-2 font-medium">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {listQ.data.map((dept) => (
                    <tr key={dept.id} className="border-b border-border last:border-0">
                      <td className="py-2 pr-4 font-mono text-xs">{dept.code}</td>
                      <td className="py-2 pr-4">{dept.name}</td>
                      <td className="py-2 pr-4 font-mono text-xs">{dept.parentId ?? '—'}</td>
                      <td className="py-2 pr-4">{dept.leader ?? '—'}</td>
                      <td className="py-2 pr-4">{dept.mobile ?? '—'}</td>
                      <td className="py-2 pr-4">{dept.email ?? '—'}</td>
                      <td className="py-2 pr-4">{dept.sortOrder}</td>
                      <td className="py-2 pr-4">{dept.status === 'ACTIVE' ? '启用' : '停用'}</td>
                      <td className="py-2">
                        <div className="flex flex-wrap space-x-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => onStartEdit(dept)}
                          >
                            编辑
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setDeleteTarget(dept)}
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
          ) : null}
        </CardContent>
      </Card>

      {deleteTarget != null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="rounded-lg bg-white p-6 shadow-lg">
            <h3 className="mb-2 font-semibold">删除部门</h3>
            <p className="mb-4 text-sm text-muted-foreground">
              确认删除「{deleteTarget.name}」({deleteTarget.code})？若存在下级部门会被拦截。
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
