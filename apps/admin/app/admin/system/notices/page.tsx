'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { trpc } from '@/lib/trpc/shared'
import { ROUTES } from '@repo/shared'
import type { NoticeRow, NoticeStatus } from '@repo/shared'
import { useState } from 'react'
import { toast } from 'sonner'

type NoticeForm = {
  title: string
  content: string
  status: NoticeStatus
}

const DEFAULT_FORM: NoticeForm = {
  title: '',
  content: '',
  status: 'DRAFT',
}

function validateForm(form: NoticeForm): boolean {
  if (form.title.trim() === '') {
    toast.error('标题不能为空')
    return false
  }
  if (form.content.trim() === '') {
    toast.error('内容不能为空')
    return false
  }
  return true
}

export default function AdminSystemNoticesPage() {
  const [keyword, setKeyword] = useState('')
  const [appliedKeyword, setAppliedKeyword] = useState('')
  const [form, setForm] = useState<NoticeForm>(DEFAULT_FORM)
  const [editing, setEditing] = useState<NoticeRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<NoticeRow | null>(null)

  const listQ = trpc.system.listNotices.useQuery({ keyword: appliedKeyword.trim() })
  const createMut = trpc.system.createNotice.useMutation()
  const updateMut = trpc.system.updateNotice.useMutation()
  const deleteMut = trpc.system.deleteNotice.useMutation()

  const handleCreate = () => {
    if (!validateForm(form)) return
    createMut.mutate(
      {
        title: form.title.trim(),
        content: form.content.trim(),
        status: form.status,
      },
      {
        onSuccess: () => {
          toast.success('通知已创建')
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
        title: form.title.trim(),
        content: form.content.trim(),
        status: form.status,
      },
      {
        onSuccess: () => {
          toast.success('通知已更新')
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
          toast.success('通知已删除')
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
          <h1 className="text-2xl font-semibold">通知管理</h1>
          <p className="mt-1 text-sm text-muted-foreground">管理系统公告通知。</p>
        </div>
        <div className="flex flex-col items-end space-y-2 sm:flex-row sm:items-center sm:space-x-4 sm:space-y-0">
          <a
            href={ROUTES.adminSystemConfigs}
            className="text-sm font-medium underline underline-offset-4"
          >
            系统配置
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
              placeholder="标题搜索"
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
          <CardTitle>{editing ? '编辑通知' : '新建通知'}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">标题</label>
            <Input
              value={form.title}
              onChange={(ev) => setForm((prev) => ({ ...prev, title: ev.target.value }))}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">内容</label>
            <textarea
              className="flex min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              value={form.content}
              onChange={(ev) => setForm((prev) => ({ ...prev, content: ev.target.value }))}
              placeholder="通知内容"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">状态</label>
            <select
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={form.status}
              onChange={(ev) =>
                setForm((prev) => ({ ...prev, status: ev.target.value as NoticeStatus }))
              }
            >
              <option value="DRAFT">草稿</option>
              <option value="PUBLISHED">已发布</option>
            </select>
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
          <CardTitle>通知列表</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="pb-2 pr-4 font-medium">标题</th>
                  <th className="pb-2 pr-4 font-medium">内容</th>
                  <th className="pb-2 pr-4 font-medium">状态</th>
                  <th className="pb-2 pr-4 font-medium">创建时间</th>
                  <th className="pb-2 font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {listQ.data?.map((notice) => (
                  <tr key={notice.id} className="border-b border-border last:border-0">
                    <td className="py-2 pr-4">{notice.title}</td>
                    <td className="py-2 pr-4 max-w-[300px] truncate">{notice.content}</td>
                    <td className="py-2 pr-4">{notice.status === 'DRAFT' ? '草稿' : '已发布'}</td>
                    <td className="py-2 pr-4 font-mono text-xs">
                      {new Date(notice.createdAt).toLocaleString('zh-CN')}
                    </td>
                    <td className="py-2">
                      <div className="flex flex-wrap space-x-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditing(notice)
                            setForm({
                              title: notice.title,
                              content: notice.content,
                              status: notice.status,
                            })
                          }}
                        >
                          编辑
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setDeleteTarget(notice)}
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
            <h3 className="mb-2 font-semibold">删除通知</h3>
            <p className="mb-4 text-sm text-muted-foreground">
              确认删除通知「{deleteTarget.title}」？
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
