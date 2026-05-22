'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { trpc } from '@/lib/trpc/shared'
import { ROUTES } from '@repo/shared'
import type { AppRouter } from '@repo/trpc'
import type { inferRouterOutputs } from '@trpc/server'
import Link from 'next/link'

type RbacOutputs = inferRouterOutputs<AppRouter>['rbac']
type PermissionRow = RbacOutputs['listPermissions'][number]
type MenuRow = RbacOutputs['listMenus'][number]

export default function AdminRbacPage() {
  const permsQ = trpc.rbac.listPermissions.useQuery()
  const menusQ = trpc.rbac.listMenus.useQuery({ keyword: '', status: null, menuType: null })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">权限与菜单</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            只读查看系统权限点与菜单配置；角色请到独立页面维护
          </p>
        </div>
        <div className="flex flex-col items-end space-y-2 sm:flex-row sm:items-center sm:space-x-4 sm:space-y-0">
          <Link
            href={ROUTES.adminRbacMenus}
            className="text-sm font-medium underline underline-offset-4"
          >
            菜单维护
          </Link>
          <Link
            href={ROUTES.adminRbacRoles}
            className="text-sm font-medium underline underline-offset-4"
          >
            角色管理
          </Link>
          <Link href={ROUTES.admin} className="text-sm font-medium underline underline-offset-4">
            返回工作台
          </Link>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>权限</CardTitle>
          <CardDescription>权限点编码（与菜单、接口校验一致）</CardDescription>
        </CardHeader>
        <CardContent>
          {permsQ.isLoading && <p className="text-muted-foreground">加载中…</p>}
          {permsQ.error && <p className="text-destructive">{permsQ.error.message}</p>}
          {permsQ.data && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="pb-2 pr-4 font-medium">编码</th>
                    <th className="pb-2 font-medium">名称</th>
                  </tr>
                </thead>
                <tbody>
                  {permsQ.data.map((p: PermissionRow) => (
                    <tr key={p.id} className="border-b border-border last:border-0">
                      <td className="py-2 pr-4 font-mono text-xs">{p.code}</td>
                      <td className="py-2">{p.name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>菜单</CardTitle>
          <CardDescription>导航项与所需权限（空表示仅登录）</CardDescription>
        </CardHeader>
        <CardContent>
          {menusQ.isLoading && <p className="text-muted-foreground">加载中…</p>}
          {menusQ.error && <p className="text-destructive">{menusQ.error.message}</p>}
          {menusQ.data && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="pb-2 pr-4 font-medium">编码</th>
                    <th className="pb-2 pr-4 font-medium">标题</th>
                    <th className="pb-2 pr-4 font-medium">路径</th>
                    <th className="pb-2 pr-4 font-medium">排序</th>
                    <th className="pb-2 font-medium">权限码</th>
                  </tr>
                </thead>
                <tbody>
                  {menusQ.data.map((m: MenuRow) => (
                    <tr key={m.id} className="border-b border-border last:border-0">
                      <td className="py-2 pr-4 font-mono text-xs">{m.code}</td>
                      <td className="py-2 pr-4">{m.name}</td>
                      <td className="py-2 pr-4 font-mono text-xs">{m.path ?? '—'}</td>
                      <td className="py-2 pr-4">{m.sortOrder}</td>
                      <td className="py-2 font-mono text-xs">{m.permissionCode ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
