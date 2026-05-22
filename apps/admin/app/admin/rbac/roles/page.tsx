'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { trpc } from '@/lib/trpc/shared'
import { cn } from '@/lib/utils'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  ROUTES,
  type RbacRoleCreateInput,
  RbacRoleCreateInputSchema,
  type RbacRoleUpdateInput,
  RbacRoleUpdateInputSchema,
} from '@repo/shared'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

function permissionIdsFromSelection(
  perms: { id: string }[] | undefined,
  sel: Record<string, boolean>,
): string[] {
  return perms?.filter((p) => sel[p.id]).map((p) => p.id) ?? []
}

export default function AdminRbacRolesPage() {
  const rolesQ = trpc.rbac.listRoles.useQuery()
  const permsQ = trpc.rbac.listPermissions.useQuery()

  const [createPermSel, setCreatePermSel] = useState<Record<string, boolean>>({})
  const [createError, setCreateError] = useState<string | null>(null)

  const createForm = useForm<RbacRoleCreateInput>({
    resolver: zodResolver(RbacRoleCreateInputSchema),
    defaultValues: { code: '', name: '', description: '', permissionIds: [] },
  })

  const createMut = trpc.rbac.createRole.useMutation()

  const [editingRoleId, setEditingRoleId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string
    name: string
    code: string
  } | null>(null)
  const detailQ = trpc.rbac.getRole.useQuery(
    { id: editingRoleId ?? '' },
    { enabled: Boolean(editingRoleId) },
  )
  const [editPermSel, setEditPermSel] = useState<Record<string, boolean>>({})
  const [editError, setEditError] = useState<string | null>(null)

  const editForm = useForm<RbacRoleUpdateInput>({
    resolver: zodResolver(RbacRoleUpdateInputSchema),
    defaultValues: { id: '' },
  })
  const { reset: resetEditForm } = editForm

  useEffect(() => {
    const d = detailQ.data
    if (!d) return
    resetEditForm({
      id: d.id,
      code: d.code,
      name: d.name,
      description: d.description ?? null,
    })
    const sel: Record<string, boolean> = {}
    for (const pid of d.permissionIds) sel[pid] = true
    setEditPermSel(sel)
    setEditError(null)
  }, [detailQ.data, resetEditForm])

  const updateMut = trpc.rbac.updateRole.useMutation()
  const deleteMut = trpc.rbac.deleteRole.useMutation()

  const editingRow = useMemo(
    () => rolesQ.data?.find((r) => r.id === editingRoleId),
    [rolesQ.data, editingRoleId],
  )

  const onCreateSubmit = createForm.handleSubmit((values) => {
    setCreateError(null)
    const permissionIds = permissionIdsFromSelection(permsQ.data, createPermSel)
    createMut.mutate(
      {
        ...values,
        description: values.description?.trim() ? values.description.trim() : null,
        permissionIds,
      },
      {
        onSuccess: () => {
          toast.success('角色创建成功', { duration: 5000 })
          void rolesQ.refetch()
          createForm.reset({ code: '', name: '', description: '', permissionIds: [] })
          setCreatePermSel({})
          setCreateError(null)
        },
        onError: (e) => {
          const msg = e.message || '创建失败'
          toast.error(msg, { duration: 6000 })
          setCreateError(msg)
        },
      },
    )
  })

  const onEditSubmit = editForm.handleSubmit((values) => {
    if (!editingRoleId || !editingRow) return
    setEditError(null)
    const permissionIds = permissionIdsFromSelection(permsQ.data, editPermSel)
    updateMut.mutate(
      {
        id: values.id,
        ...(!editingRow.isSystem ? { code: values.code } : {}),
        name: values.name,
        description: values.description?.trim() ? values.description.trim() : null,
        permissionIds,
      },
      {
        onSuccess: () => {
          toast.success('角色已保存', { duration: 5000 })
          void rolesQ.refetch()
          if (editingRoleId) void detailQ.refetch()
          setEditError(null)
        },
        onError: (e) => {
          const msg = e.message || '保存失败'
          toast.error(msg, { duration: 6000 })
          setEditError(msg)
        },
      },
    )
  })

  const toggleCreatePerm = (id: string) => {
    setCreatePermSel((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const toggleEditPerm = (id: string) => {
    setEditPermSel((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const confirmDeleteRole = useCallback(() => {
    if (!deleteTarget) return
    const { id } = deleteTarget
    setDeleteTarget(null)
    deleteMut.mutate(
      { id },
      {
        onSuccess: () => {
          toast.success('角色已删除', { duration: 4000 })
          void rolesQ.refetch()
          setEditingRoleId(null)
        },
        onError: (e) => {
          toast.error(e.message || '删除失败', { duration: 6000 })
        },
      },
    )
  }, [deleteMut, deleteTarget, rolesQ])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">角色管理</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            新建自定义角色、调整权限绑定；内置角色可改名称与权限，不可删除或改编码
          </p>
        </div>
        <div className="flex flex-col items-end space-y-2 sm:flex-row sm:items-center sm:space-x-4 sm:space-y-0">
          <a
            href={ROUTES.adminRbacMenus}
            className="text-sm font-medium underline underline-offset-4"
          >
            菜单维护
          </a>
          <a href={ROUTES.adminRbac} className="text-sm font-medium underline underline-offset-4">
            权限与菜单概览
          </a>
          <a href={ROUTES.admin} className="text-sm font-medium underline underline-offset-4">
            返回工作台
          </a>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>新建角色</CardTitle>
          <CardDescription>
            编码创建后建议勿随意修改；删除前需确保无用户仍引用该角色
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onCreateSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="role-code" className="mb-1 block text-sm font-medium">
                编码
              </label>
              <Input
                id="role-code"
                className="font-mono text-xs"
                autoComplete="off"
                placeholder="例如 content_editor"
                {...createForm.register('code')}
              />
              {createForm.formState.errors.code && (
                <p className="mt-1 text-sm text-destructive">
                  {createForm.formState.errors.code.message}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="role-name" className="mb-1 block text-sm font-medium">
                名称
              </label>
              <Input id="role-name" {...createForm.register('name')} />
              {createForm.formState.errors.name && (
                <p className="mt-1 text-sm text-destructive">
                  {createForm.formState.errors.name.message}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="role-desc" className="mb-1 block text-sm font-medium">
                说明（可选）
              </label>
              <textarea
                id="role-desc"
                rows={3}
                className={cn(
                  'flex min-h-[80px] w-full rounded-md border border-border bg-transparent px-3 py-2 text-sm',
                  'placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2',
                  'focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-50',
                )}
                {...createForm.register('description')}
              />
            </div>
            <div>
              <p className="mb-2 text-sm font-medium">权限</p>
              {permsQ.isLoading && <p className="text-sm text-muted-foreground">加载权限列表…</p>}
              {permsQ.data && (
                <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                  {permsQ.data.map((p) => (
                    <label key={p.id} className="flex cursor-pointer items-center">
                      <input
                        type="checkbox"
                        className="mr-2 h-4 w-4 rounded border border-border"
                        checked={!!createPermSel[p.id]}
                        onChange={() => toggleCreatePerm(p.id)}
                      />
                      <span className="text-sm">
                        {p.name}{' '}
                        <span className="font-mono text-xs text-muted-foreground">({p.code})</span>
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>
            {createError && <p className="text-sm text-destructive">{createError}</p>}
            <Button type="submit" disabled={createMut.isPending || permsQ.isLoading}>
              {createMut.isPending ? '创建中…' : '创建角色'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {editingRoleId && detailQ.data && editingRow && (
        <Card>
          <CardHeader>
            <CardTitle>编辑角色：{editingRow.name}</CardTitle>
            <CardDescription>
              {editingRow.isSystem ? '内置角色：编码不可修改' : '可修改编码、名称与权限集合'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onEditSubmit} className="space-y-4" noValidate>
              <input type="hidden" {...editForm.register('id')} />
              {!editingRow.isSystem && (
                <div>
                  <label htmlFor="edit-role-code" className="mb-1 block text-sm font-medium">
                    编码
                  </label>
                  <Input
                    id="edit-role-code"
                    className="font-mono text-xs"
                    {...editForm.register('code')}
                  />
                  {editForm.formState.errors.code && (
                    <p className="mt-1 text-sm text-destructive">
                      {editForm.formState.errors.code.message}
                    </p>
                  )}
                </div>
              )}
              <div>
                <label htmlFor="edit-role-name" className="mb-1 block text-sm font-medium">
                  名称
                </label>
                <Input id="edit-role-name" {...editForm.register('name')} />
                {editForm.formState.errors.name && (
                  <p className="mt-1 text-sm text-destructive">
                    {editForm.formState.errors.name.message}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="edit-role-desc" className="mb-1 block text-sm font-medium">
                  说明
                </label>
                <textarea
                  id="edit-role-desc"
                  rows={3}
                  className={cn(
                    'flex min-h-[80px] w-full rounded-md border border-border bg-transparent px-3 py-2 text-sm',
                    'placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2',
                    'focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-50',
                  )}
                  {...editForm.register('description')}
                />
              </div>
              <div>
                <p className="mb-2 text-sm font-medium">权限</p>
                {permsQ.data && (
                  <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                    {permsQ.data.map((p) => (
                      <label key={p.id} className="flex cursor-pointer items-center">
                        <input
                          type="checkbox"
                          className="mr-2 h-4 w-4 rounded border border-border"
                          checked={!!editPermSel[p.id]}
                          onChange={() => toggleEditPerm(p.id)}
                        />
                        <span className="text-sm">
                          {p.name}{' '}
                          <span className="font-mono text-xs text-muted-foreground">
                            ({p.code})
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
              {editError && <p className="text-sm text-destructive">{editError}</p>}
              {detailQ.isError && (
                <p className="text-sm text-destructive">{detailQ.error.message}</p>
              )}
              <div className="flex flex-wrap items-center space-x-3">
                <Button type="submit" disabled={updateMut.isPending}>
                  {updateMut.isPending ? '保存中…' : '保存'}
                </Button>
                <Button type="button" variant="outline" onClick={() => setEditingRoleId(null)}>
                  取消
                </Button>
                {!editingRow.isSystem && editingRow.userCount === 0 && (
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={deleteMut.isPending}
                    onClick={() =>
                      setDeleteTarget({
                        id: editingRow.id,
                        name: editingRow.name,
                        code: editingRow.code,
                      })
                    }
                  >
                    {deleteMut.isPending ? '删除中…' : '删除角色'}
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {editingRoleId && detailQ.isLoading && (
        <p className="text-sm text-muted-foreground">加载角色详情…</p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>全部角色</CardTitle>
          <CardDescription>用户数含该角色的账号数量；权限数为已勾选的权限点数量</CardDescription>
        </CardHeader>
        <CardContent>
          {rolesQ.isLoading && <p className="text-muted-foreground">加载中…</p>}
          {rolesQ.error && <p className="text-destructive">{rolesQ.error.message}</p>}
          {rolesQ.data && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="pb-2 pr-4 font-medium">编码</th>
                    <th className="pb-2 pr-4 font-medium">名称</th>
                    <th className="pb-2 pr-4 font-medium">内置</th>
                    <th className="pb-2 pr-4 font-medium">用户数</th>
                    <th className="pb-2 pr-4 font-medium">权限数</th>
                    <th className="pb-2 font-medium">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {rolesQ.data.map((r) => (
                    <tr key={r.id} className="border-b border-border last:border-0">
                      <td className="py-2 pr-4 font-mono text-xs">{r.code}</td>
                      <td className="py-2 pr-4">{r.name}</td>
                      <td className="py-2 pr-4">{r.isSystem ? '是' : '否'}</td>
                      <td className="py-2 pr-4">{r.userCount}</td>
                      <td className="py-2 pr-4">{r.permissionCount}</td>
                      <td className="py-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingRoleId(r.id)}
                        >
                          编辑
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
      {deleteTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="rounded-lg bg-white p-6 shadow-lg">
            <h3 className="mb-2 font-semibold">删除角色</h3>
            <p className="mb-4 text-sm text-muted-foreground">
              确认删除角色「{deleteTarget.name}」（{deleteTarget.code}）？此操作不可恢复。
            </p>
            <div className="flex space-x-3">
              <Button
                type="button"
                variant="destructive"
                onClick={confirmDeleteRole}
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
      ) : null}
    </div>
  )
}
