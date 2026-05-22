'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { trpc } from '@/lib/trpc/shared'
import { ROUTES } from '@repo/shared'
import type { DictTypeRow, SystemStatus } from '@repo/shared'
import { useState } from 'react'
import { toast } from 'sonner'

type DictTypeForm = {
  code: string
  name: string
  remark: string
  status: SystemStatus
}

const DEFAULT_TYPE_FORM: DictTypeForm = {
  code: '',
  name: '',
  remark: '',
  status: 'ACTIVE',
}

function toNullable(v: string): string | null {
  const t = v.trim()
  return t.length > 0 ? t : null
}

function validateTypeForm(form: DictTypeForm): boolean {
  if (form.code.trim() === '') {
    toast.error('字典类型编码不能为空')
    return false
  }
  if (form.name.trim() === '') {
    toast.error('字典类型名称不能为空')
    return false
  }
  return true
}

export default function AdminSystemDictsPage() {
  const [typeFilters, setTypeFilters] = useState({
    keyword: '',
    status: 'ALL' as SystemStatus | 'ALL',
  })
  const [appliedTypeFilters, setAppliedTypeFilters] = useState(typeFilters)

  const [typeForm, setTypeForm] = useState<DictTypeForm>(DEFAULT_TYPE_FORM)
  const [editingType, setEditingType] = useState<DictTypeRow | null>(null)
  const [deleteTypeTarget, setDeleteTypeTarget] = useState<DictTypeRow | null>(null)

  const typesQ = trpc.system.listDictTypes.useQuery({
    keyword: appliedTypeFilters.keyword.trim(),
    status: appliedTypeFilters.status === 'ALL' ? null : appliedTypeFilters.status,
  })

  const createTypeMut = trpc.system.createDictType.useMutation()
  const updateTypeMut = trpc.system.updateDictType.useMutation()
  const deleteTypeMut = trpc.system.deleteDictType.useMutation()

  const handleCreateType = () => {
    if (!validateTypeForm(typeForm)) return
    createTypeMut.mutate(
      {
        code: typeForm.code.trim(),
        name: typeForm.name.trim(),
        remark: toNullable(typeForm.remark),
        status: typeForm.status,
      },
      {
        onSuccess: () => {
          toast.success('字典类型已创建')
          setTypeForm(DEFAULT_TYPE_FORM)
          void typesQ.refetch()
        },
        onError: (err: unknown) => toast.error((err as Error)?.message || '创建失败'),
      },
    )
  }

  const handleUpdateType = () => {
    if (!editingType || !validateTypeForm(typeForm)) return
    updateTypeMut.mutate(
      {
        id: editingType.id,
        code: typeForm.code.trim(),
        name: typeForm.name.trim(),
        remark: toNullable(typeForm.remark),
        status: typeForm.status,
      },
      {
        onSuccess: () => {
          toast.success('字典类型已更新')
          setEditingType(null)
          void typesQ.refetch()
        },
        onError: (err: unknown) => toast.error((err as Error)?.message || '更新失败'),
      },
    )
  }

  const handleDeleteType = () => {
    if (!deleteTypeTarget) return
    deleteTypeMut.mutate(
      { id: deleteTypeTarget.id },
      {
        onSuccess: () => {
          toast.success('字典类型已删除')
          setDeleteTypeTarget(null)
          void typesQ.refetch()
        },
        onError: (err: unknown) => toast.error((err as Error)?.message || '删除失败'),
      },
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">数据字典</h1>
          <p className="mt-1 text-sm text-muted-foreground">管理字典类型。</p>
        </div>
        <a href={ROUTES.admin} className="text-sm font-medium underline underline-offset-4">
          返回工作台
        </a>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>字典类型</CardTitle>
          <CardDescription>维护字典分类</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-4 sm:flex-row">
            <Input
              className="flex-1"
              placeholder="编码、名称搜索"
              value={typeFilters.keyword}
              onChange={(ev) => setTypeFilters((prev) => ({ ...prev, keyword: ev.target.value }))}
            />
            <select
              className="flex h-10 w-32 rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={typeFilters.status}
              onChange={(ev) =>
                setTypeFilters((prev) => ({
                  ...prev,
                  status: ev.target.value as SystemStatus | 'ALL',
                }))
              }
            >
              <option value="ALL">全部</option>
              <option value="ACTIVE">启用</option>
              <option value="DISABLED">停用</option>
            </select>
            <Button type="button" onClick={() => setAppliedTypeFilters(typeFilters)}>
              查询
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-sm font-medium">编码</label>
              <Input
                value={typeForm.code}
                onChange={(ev) => setTypeForm((prev) => ({ ...prev, code: ev.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">名称</label>
              <Input
                value={typeForm.name}
                onChange={(ev) => setTypeForm((prev) => ({ ...prev, name: ev.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">备注</label>
              <Input
                value={typeForm.remark}
                onChange={(ev) => setTypeForm((prev) => ({ ...prev, remark: ev.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">状态</label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={typeForm.status}
                onChange={(ev) =>
                  setTypeForm((prev) => ({ ...prev, status: ev.target.value as SystemStatus }))
                }
              >
                <option value="ACTIVE">启用</option>
                <option value="DISABLED">停用</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap space-x-3">
            <Button
              type="button"
              onClick={editingType ? handleUpdateType : handleCreateType}
              disabled={editingType ? updateTypeMut.isPending : createTypeMut.isPending}
            >
              {editingType ? '保存' : '创建'}
            </Button>
            {editingType && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setEditingType(null)
                  setTypeForm(DEFAULT_TYPE_FORM)
                }}
              >
                取消
              </Button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="pb-2 pr-4 font-medium">编码</th>
                  <th className="pb-2 pr-4 font-medium">名称</th>
                  <th className="pb-2 pr-4 font-medium">备注</th>
                  <th className="pb-2 pr-4 font-medium">状态</th>
                  <th className="pb-2 font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {typesQ.data?.map((type) => (
                  <tr key={type.id} className="border-b border-border last:border-0">
                    <td className="py-2 pr-4 font-mono text-xs">{type.code}</td>
                    <td className="py-2 pr-4">{type.name}</td>
                    <td className="py-2 pr-4">{type.remark ?? '—'}</td>
                    <td className="py-2 pr-4">{type.status === 'ACTIVE' ? '启用' : '停用'}</td>
                    <td className="py-2">
                      <div className="flex flex-wrap space-x-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingType(type)
                            setTypeForm({
                              code: type.code,
                              name: type.name,
                              remark: type.remark ?? '',
                              status: type.status,
                            })
                          }}
                        >
                          编辑
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setDeleteTypeTarget(type)}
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

      {deleteTypeTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="rounded-lg bg-white p-6 shadow-lg">
            <h3 className="mb-2 font-semibold">删除字典类型</h3>
            <p className="mb-4 text-sm text-muted-foreground">
              确认删除「{deleteTypeTarget.name}」({deleteTypeTarget.code}
              )？关联的字典数据也会被删除。
            </p>
            <div className="flex space-x-3">
              <Button
                type="button"
                variant="destructive"
                onClick={handleDeleteType}
                disabled={deleteTypeMut.isPending}
              >
                {deleteTypeMut.isPending ? '删除中…' : '删除'}
              </Button>
              <Button type="button" variant="outline" onClick={() => setDeleteTypeTarget(null)}>
                取消
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
