import { auth } from '@/auth'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ROUTES } from '@repo/shared'
import Link from 'next/link'

export default async function AdminHomePage() {
  const session = await auth()
  const email = session?.user?.email ?? ''

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">工作台</h1>
        <p className="mt-1 text-sm text-muted-foreground">系统管理概览；请从左侧进入各子模块。</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>当前会话</CardTitle>
          <CardDescription>已登录管理端</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p>
            <span className="text-muted-foreground">账号：</span>
            <span className="font-mono text-xs">{email}</span>
          </p>
          <p className="text-muted-foreground">
            用户与角色维护请使用左侧菜单；超级管理员可配置菜单树与权限点。
          </p>
          <div className="flex flex-wrap space-x-4 space-y-2">
            <Link
              href={ROUTES.adminUsers}
              className="text-sm font-medium text-primary underline underline-offset-4"
            >
              前往用户管理
            </Link>
            <Link
              href={ROUTES.adminSystemDepts}
              className="text-sm font-medium text-primary underline underline-offset-4"
            >
              前往组织架构
            </Link>
            <Link
              href={ROUTES.adminSystemDicts}
              className="text-sm font-medium text-primary underline underline-offset-4"
            >
              前往系统配置
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
