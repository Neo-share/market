'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { trpc } from '@/lib/trpc/shared'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  type AdminUserRoleRow,
  RBAC_PERMISSION_CODES,
  ROUTES,
  SUPER_ADMIN_EMAIL,
  UserAdminCreateFormSchema,
  type UserAdminCreateFormValues,
  type UserAdminListOutput,
  hasRbacPermission,
} from '@repo/shared'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

const PAGE_SIZE = 20

export default function AdminUsersPage() {
  const { data: sessionData } = useSession()
  const permCodes = sessionData?.user?.permissionCodes ?? []
  const myUserId = sessionData?.user?.id
  const canCreate = hasRbacPermission(permCodes, RBAC_PERMISSION_CODES.USER_CREATE)
  const canAssign = hasRbacPermission(permCodes, RBAC_PERMISSION_CODES.USER_ASSIGN_ROLES)
  const canSetEnabled = hasRbacPermission(permCodes, RBAC_PERMISSION_CODES.USER_SET_ENABLED)
  const canResetPassword = hasRbacPermission(permCodes, RBAC_PERMISSION_CODES.USER_RESET_PASSWORD)

  const [skip, setSkip] = useState(0)
  const listQuery = trpc.user.listForAdmin.useQuery({ skip, take: PAGE_SIZE })
  const rolesQuery = trpc.user.listAssignableRoles.useQuery(undefined, { retry: false })

  const adminList = listQuery.data as UserAdminListOutput | undefined
  const assignableRoles = rolesQuery.data as AdminUserRoleRow[] | undefined

  const [createError, setCreateError] = useState<string | null>(null)
  const [selectedCreateRoleIds, setSelectedCreateRoleIds] = useState<Record<string, boolean>>({})

  const createForm = useForm<UserAdminCreateFormValues>({
    resolver: zodResolver(UserAdminCreateFormSchema),
    defaultValues: { email: '', password: '', name: '' },
  })

  const createMut = trpc.user.createByAdmin.useMutation()

  const [editingUserId, setEditingUserId] = useState<string | null>(null)
  const [assignRoleSelection, setAssignRoleSelection] = useState<Record<string, boolean>>({})
  const [assignError, setAssignError] = useState<string | null>(null)

  const editingRow = useMemo(
    () => adminList?.items.find((u) => u.id === editingUserId),
    [adminList?.items, editingUserId],
  )

  const setRolesMut = trpc.user.setRolesByAdmin.useMutation()
  const setEnabledMut = trpc.user.setAccountEnabledByAdmin.useMutation()
  const resetPwdMut = trpc.user.resetPasswordByAdmin.useMutation()

  const [pendingDisableUserId, setPendingDisableUserId] = useState<string | null>(null)
  const [resetTargetId, setResetTargetId] = useState<string | null>(null)
  const [resetPwd, setResetPwd] = useState('')

  const page = useMemo(() => Math.floor(skip / PAGE_SIZE) + 1, [skip])
  const totalPages = useMemo(() => {
    const t = adminList?.total ?? 0
    return Math.max(1, Math.ceil(t / PAGE_SIZE))
  }, [adminList?.total])

  const canPrev = skip > 0
  const canNext = adminList ? skip + PAGE_SIZE < adminList.total : false

  const canLoadRoles = assignableRoles != null
  const showCreatePanel = canCreate && canLoadRoles
  const toggleCreateRole = (id: string) => {
    setSelectedCreateRoleIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const onCreateSubmit = createForm.handleSubmit((values) => {
    setCreateError(null)
    const roleIds =
      assignableRoles?.filter((r) => selectedCreateRoleIds[r.id]).map((r) => r.id) ?? []
    if (roleIds.length === 0) {
      const msg = '请至少选择一个角色'
      toast.error(msg)
      setCreateError(msg)
      return
    }
    createMut.mutate(
      { ...values, roleIds },
      {
        onSuccess: () => {
          toast.success('用户创建成功', { duration: 5000 })
          void listQuery.refetch()
          createForm.reset({ email: '', password: '', name: '' })
          setSelectedCreateRoleIds({})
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

  const openAssign = (userId: string) => {
    const row = adminList?.items.find((u) => u.id === userId)
    if (!row) return
    setEditingUserId(userId)
    setAssignError(null)
    const sel: Record<string, boolean> = {}
    for (const r of row.roles) sel[r.id] = true
    setAssignRoleSelection(sel)
  }

  const pendingDisableUser = useMemo(
    () => adminList?.items.find((u) => u.id === pendingDisableUserId),
    [adminList?.items, pendingDisableUserId],
  )

  const onConfirmDisable = () => {
    if (!pendingDisableUserId) return
    setEnabledMut.mutate(
      { userId: pendingDisableUserId, accountEnabled: false },
      {
        onSuccess: () => {
          toast.success('已禁用该账号登录')
          setPendingDisableUserId(null)
          void listQuery.refetch()
        },
        onError: (e) => toast.error(e.message || '操作失败'),
      },
    )
  }

  const onEnableUser = (userId: string) => {
    setEnabledMut.mutate(
      { userId, accountEnabled: true },
      {
        onSuccess: () => {
          toast.success('已恢复登录')
          void listQuery.refetch()
        },
        onError: (e) => toast.error(e.message || '操作失败'),
      },
    )
  }

  const onSubmitResetPassword = () => {
    if (!resetTargetId) return
    if (resetPwd.length < 8) {
      toast.error('密码至少 8 位')
      return
    }
    resetPwdMut.mutate(
      { userId: resetTargetId, newPassword: resetPwd },
      {
        onSuccess: () => {
          toast.success('密码已重置')
          setResetTargetId(null)
          setResetPwd('')
          void listQuery.refetch()
        },
        onError: (e) => toast.error(e.message || '重置失败'),
      },
    )
  }

  const onSaveRoles = () => {
    if (!editingUserId) return
    setAssignError(null)
    const roleIds = assignableRoles?.filter((r) => assignRoleSelection[r.id]).map((r) => r.id) ?? []
    if (roleIds.length === 0) {
      setAssignError('至少保留一个角色')
      return
    }
    setRolesMut.mutate(
      { userId: editingUserId, roleIds },
      {
        onSuccess: () => {
          toast.success('角色已更新', { duration: 4000 })
          void listQuery.refetch()
          setEditingUserId(null)
          setAssignError(null)
        },
        onError: (e) => {
          const msg = e.message || '保存失败'
          toast.error(msg, { duration: 6000 })
          setAssignError(msg)
        },
      },
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">用户管理</h1>
          <p className="mt-1 text-sm text-muted-foreground">查看、创建用户并分配角色</p>
        </div>
        <Link href={ROUTES.admin} className="text-sm font-medium underline underline-offset-4">
          返回工作台
        </Link>
      </div>

      {showCreatePanel && (
        <Card>
          <CardHeader>
            <CardTitle>新建用户</CardTitle>
            <CardDescription>
              需具备 user:create 权限；非超级管理员无法分配 super_admin 角色
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onCreateSubmit} className="space-y-4" noValidate>
              <div>
                <label htmlFor="create-email" className="mb-1 block text-sm font-medium">
                  邮箱
                </label>
                <Input
                  id="create-email"
                  type="email"
                  autoComplete="off"
                  {...createForm.register('email')}
                />
                {createForm.formState.errors.email && (
                  <p className="mt-1 text-sm text-destructive">
                    {createForm.formState.errors.email.message}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="create-name" className="mb-1 block text-sm font-medium">
                  姓名（可选）
                </label>
                <Input id="create-name" {...createForm.register('name')} />
              </div>
              <div>
                <label htmlFor="create-password" className="mb-1 block text-sm font-medium">
                  初始密码（至少 8 位）
                </label>
                <Input
                  id="create-password"
                  type="password"
                  autoComplete="new-password"
                  {...createForm.register('password')}
                />
                {createForm.formState.errors.password && (
                  <p className="mt-1 text-sm text-destructive">
                    {createForm.formState.errors.password.message}
                  </p>
                )}
              </div>
              <div>
                <p className="mb-2 text-sm font-medium">角色</p>
                <div className="space-y-2">
                  {assignableRoles?.map((r) => (
                    <label key={r.id} className="flex cursor-pointer items-center">
                      <input
                        type="checkbox"
                        className="mr-2 h-4 w-4 rounded border border-border"
                        checked={!!selectedCreateRoleIds[r.id]}
                        onChange={() => toggleCreateRole(r.id)}
                      />
                      <span className="text-sm">
                        {r.name}{' '}
                        <span className="font-mono text-xs text-muted-foreground">({r.code})</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              {createError && <p className="text-sm text-destructive">{createError}</p>}
              <Button type="submit" disabled={createMut.isPending}>
                {createMut.isPending ? '创建中…' : '创建用户'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {rolesQuery.isError && (
        <p className="text-sm text-muted-foreground">
          无法加载角色列表（需 user:create 或 user:assign_roles）。仅具备 user:list 时只能查看下表。
        </p>
      )}

      {listQuery.isLoading && <p className="text-muted-foreground">加载中…</p>}
      {listQuery.error && (
        <div className="text-destructive">
          <p>加载失败：{listQuery.error.message}</p>
          <p className="mt-2 text-sm text-muted-foreground">
            需要具备权限 <span className="font-mono">user:list</span>。请执行{' '}
            <span className="font-mono">pnpm db:seed</span> 更新权限后重新登录。
          </p>
        </div>
      )}

      {editingRow && canLoadRoles && canAssign && (
        <Card>
          <CardHeader>
            <CardTitle>编辑角色：{editingRow.email}</CardTitle>
            <CardDescription>需具备 user:assign_roles 权限</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {assignableRoles?.map((r) => (
                <label key={r.id} className="flex cursor-pointer items-center">
                  <input
                    type="checkbox"
                    className="mr-2 h-4 w-4 rounded border-border"
                    checked={!!assignRoleSelection[r.id]}
                    onChange={() =>
                      setAssignRoleSelection((prev) => ({ ...prev, [r.id]: !prev[r.id] }))
                    }
                  />
                  <span className="text-sm">
                    {r.name}{' '}
                    <span className="font-mono text-xs text-muted-foreground">({r.code})</span>
                  </span>
                </label>
              ))}
            </div>
            {assignError && <p className="mt-3 text-sm text-destructive">{assignError}</p>}
            <div className="mt-4 flex items-center space-x-3">
              <Button type="button" onClick={onSaveRoles} disabled={setRolesMut.isPending}>
                {setRolesMut.isPending ? '保存中…' : '保存角色'}
              </Button>
              <Button type="button" variant="outline" onClick={() => setEditingUserId(null)}>
                取消
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {resetTargetId && (
        <Card>
          <CardHeader>
            <CardTitle>重置密码</CardTitle>
            <CardDescription>为用户设置新的登录密码（至少 8 位）</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label htmlFor="reset-pwd" className="mb-1 block text-sm font-medium">
                新密码
              </label>
              <Input
                id="reset-pwd"
                type="password"
                autoComplete="new-password"
                value={resetPwd}
                onChange={(ev) => setResetPwd(ev.target.value)}
              />
            </div>
            <div className="flex flex-wrap space-x-3">
              <Button
                type="button"
                onClick={onSubmitResetPassword}
                disabled={resetPwdMut.isPending}
              >
                {resetPwdMut.isPending ? '提交中…' : '确认重置'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setResetTargetId(null)
                  setResetPwd('')
                }}
              >
                取消
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {adminList && (
        <Card>
          <CardHeader>
            <CardTitle>注册用户</CardTitle>
            <CardDescription>
              共 {adminList.total} 人 · 第 {page} / {totalPages} 页
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="pb-2 pr-4 font-medium">邮箱</th>
                    <th className="pb-2 pr-4 font-medium">姓名</th>
                    <th className="pb-2 pr-4 font-medium">角色</th>
                    <th className="pb-2 pr-4 font-medium">账号状态</th>
                    <th className="pb-2 pr-4 font-medium">邮箱已验证</th>
                    <th className="pb-2 pr-4 font-medium">密码</th>
                    <th className="pb-2 pr-4 font-medium">注册时间</th>
                    <th className="pb-2 font-medium">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {adminList.items.map((u) => {
                    const isReservedSuper =
                      u.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()
                    const canDisableThis =
                      u.accountEnabled && canSetEnabled && !isReservedSuper && u.id !== myUserId
                    return (
                      <tr key={u.id} className="border-b border-border last:border-0">
                        <td className="py-3 pr-4 font-mono text-xs">{u.email}</td>
                        <td className="py-3 pr-4">{u.name ?? '—'}</td>
                        <td className="py-3 pr-4">
                          <span className="text-xs text-muted-foreground">
                            {u.roles.length === 0 ? '—' : u.roles.map((r) => r.name).join('、')}
                          </span>
                        </td>
                        <td className="py-3 pr-4">{u.accountEnabled ? '正常' : '已禁用'}</td>
                        <td className="py-3 pr-4">{u.emailVerified ? '是' : '否'}</td>
                        <td className="py-3 pr-4">{u.hasPassword ? '是' : '否'}</td>
                        <td className="py-3 pr-4 text-muted-foreground">
                          {new Date(u.createdAt).toLocaleString()}
                        </td>
                        <td className="py-3">
                          <div className="flex flex-col space-y-2">
                            {canAssign && canLoadRoles && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => openAssign(u.id)}
                              >
                                编辑角色
                              </Button>
                            )}
                            {canSetEnabled && !u.accountEnabled && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={setEnabledMut.isPending}
                                onClick={() => onEnableUser(u.id)}
                              >
                                恢复登录
                              </Button>
                            )}
                            {canDisableThis && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setPendingDisableUserId(u.id)}
                              >
                                禁用登录
                              </Button>
                            )}
                            {canResetPassword && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setResetTargetId(u.id)
                                  setResetPwd('')
                                }}
                              >
                                重置密码
                              </Button>
                            )}
                            {!(
                              (canAssign && canLoadRoles) ||
                              (canSetEnabled && !u.accountEnabled) ||
                              canDisableThis ||
                              canResetPassword
                            ) && <span className="text-muted-foreground">—</span>}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {adminList.items.length === 0 && <p className="mt-4 text-muted-foreground">暂无用户</p>}
            <div className="mt-6 flex items-center justify-between">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!canPrev || listQuery.isFetching}
                onClick={() => setSkip((s) => Math.max(0, s - PAGE_SIZE))}
              >
                上一页
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!canNext || listQuery.isFetching}
                onClick={() => setSkip((s) => s + PAGE_SIZE)}
              >
                下一页
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {pendingDisableUserId != null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="rounded-lg bg-white p-6 shadow-lg">
            <h3 className="mb-2 font-semibold">禁用用户登录</h3>
            <p className="mb-4 text-sm text-muted-foreground">
              禁用后该用户将无法使用邮箱密码登录：
              <span className="font-mono text-xs"> {pendingDisableUser?.email}</span>
            </p>
            <div className="flex space-x-3">
              <Button
                type="button"
                variant="destructive"
                onClick={onConfirmDisable}
                disabled={setEnabledMut.isPending}
              >
                {setEnabledMut.isPending ? '禁用中…' : '禁用'}
              </Button>
              <Button type="button" variant="outline" onClick={() => setPendingDisableUserId(null)}>
                取消
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
