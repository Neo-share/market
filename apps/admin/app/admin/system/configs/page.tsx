'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { trpc } from '@/lib/trpc/shared'
import { ROUTES } from '@repo/shared'
import type { ConfigRow } from '@repo/shared'
import { useState } from 'react'
import { toast } from 'sonner'

type ConfigForm = {
  key: string
  name: string
  value: string
  remark: string
}

const DEFAULT_FORM: ConfigForm = {
  key: '',
  name: '',
  value: '',
  remark: '',
}

function validateForm(form: ConfigForm): boolean {
  if (form.key.trim() === '') {
    toast.error('配置键不能为空')
    return false
  }
  if (form.name.trim() === '') {
    toast.error('配置名称不能为空')
    return false
  }
  if (form.value.trim() === '') {
    toast.error('配置值不能为空')
    return false
  }
  return true
}

export default function AdminSystemConfigsPage() {
  const [keyword, setKeyword] = useState('')
  const [appliedKeyword, setAppliedKeyword] = useState('')
  const [form, setForm] = useState<ConfigForm>(DEFAULT_FORM)
  const [editing, setEditing] = useState<ConfigRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ConfigRow | null>(null)

  const listQ = trpc.system.listConfigs.useQuery({ keyword: appliedKeyword.trim() })
  const createMut = trpc.system.createConfig.useMutation()
  const updateMut = trpc.system.updateConfig.useMutation()
  const deleteMut = trpc.system.deleteConfig.useMutation()

  const handleCreate = () => {
    if (!validateForm(form)) return
    createMut.mutate(
      {
        key: form.key.trim(),
        name: form.name.trim(),
        value: form.value.trim(),
        remark: form.remark.trim() || null,
      },
      {
        onSuccess: () => {
          toast.success('配置已创建')
          setForm(DEFAULT_FORM)
          void listQ.refetch()
        },
        onError: (err: unknown) => toast.error((err as Error)?.message || '创建失败'),
      },
    )
  }

  const handleUpdate = () => {
    if (!editing || !validateForm(form)) return
    updateMut.mutate(
      {
        id: editing.id,
        key: form.key.trim(),
        name: form.name.trim(),
        value: form.value.trim(),
        remark: form.remark.trim() || null,
      },
      {
        onSuccess: () => {
          toast.success('配置已更新')
          setEditing(null)
          void listQ.refetch()
        },
        onError: (err: unknown) => toast.error((err as Error)?.message || '更新失败'),
      },
    )
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    deleteMut.mutate(
      { id: deleteTarget.id },
      {
        onSuccess: () => {
          toast.success('配置已删除')
          setDeleteTarget(null)
          void listQ.refetch()
        },
        onError: (err: unknown) => toast.error((err as Error)?.message || '删除失败'),
      },
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">系统配置</h1>
          <p className="mt-1 text-sm text-muted-foreground">管理系统运行参数配置。</p>
        </div>
        <div className="flex flex-col items-end space-y-2 sm:flex-row sm:items-center sm:space-x-4 sm:space-y-0">
          <a
            href={ROUTES.adminSystemNotices}
            className="text-sm font-medium underline underline-offset-4"
          >
            通知管理
          </a>
          <a href={ROUTES.admin} className="text-sm font-medium underline underline-offset-4">
            返回工作台
          </a>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>筛选</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row">
            <Input
              className="flex-1"
              placeholder="键或名称"
              value={keyword}
              onChange={(ev) => setKeyword(ev.target.value)}
            />
            <Button type="button" onClick={() => setAppliedKeyword(keyword)}>
              查询
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setKeyword('')
                setAppliedKeyword('')
              }}
            >
              重置
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{editing ? '编辑配置' : '新建配置'}</CardTitle>
          <CardDescription>配置键全局唯一</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-sm font-medium">键</label>
              <Input
                value={form.key}
                onChange={(ev) => setForm((prev) => ({ ...prev, key: ev.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">名称</label>
              <Input
                value={form.name}
                onChange={(ev) => setForm((prev) => ({ ...prev, name: ev.target.value }))}
              />
            </div>
            <div className="lg:col-span-2">
              <label className="mb-1 block text-sm font-medium">值</label>
              <Input
                value={form.value}
                onChange={(ev) => setForm((prev) => ({ ...prev, value: ev.target.value }))}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">备注</label>
            <Input
              value={form.remark}
              onChange={(ev) => setForm((prev) => ({ ...prev, remark: ev.target.value }))}
            />
          </div>
          <div className="flex flex-wrap space-x-3">
            <Button
              type="button"
              onClick={editing ? handleUpdate : handleCreate}
              disabled={editing ? updateMut.isPending : createMut.isPending}
            >
              {editing ? '保存' : '创建'}
            </Button>
            {editing && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setEditing(null)
                  setForm(DEFAULT_FORM)
                }}
              >
                取消
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>配置列表</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="pb-2 pr-4 font-medium">键</th>
                  <th className="pb-2 pr-4 font-medium">名称</th>
                  <th className="pb-2 pr-4 font-medium">值</th>
                  <th className="pb-2 pr-4 font-medium">备注</th>
                  <th className="pb-2 font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {listQ.data?.map((config) => (
                  <tr key={config.id} className="border-b border-border last:border-0">
                    <td className="py-2 pr-4 font-mono text-xs">{config.key}</td>
                    <td className="py-2 pr-4">{config.name}</td>
                    <td className="py-2 pr-4 font-mono text-xs max-w-[200px] truncate">
                      {config.value}
                    </td>
                    <td className="py-2 pr-4">{config.remark ?? '—'}</td>
                    <td className="py-2">
                      <div className="flex flex-wrap space-x-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditing(config)
                            setForm({
                              key: config.key,
                              name: config.name,
                              value: config.value,
                              remark: config.remark ?? '',
                            })
                          }}
                        >
                          编辑
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setDeleteTarget(config)}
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
        </CardContent>
      </Card>

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="rounded-lg bg-white p-6 shadow-lg">
            <h3 className="mb-2 font-semibold">删除配置</h3>
            <p className="mb-4 text-sm text-muted-foreground">
              确认删除「{deleteTarget.name}」({deleteTarget.key})？
            </p>
            <div className="flex space-x-3">
              <Button
                type="button"
                variant="destructive"
                onClick={handleDelete}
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
