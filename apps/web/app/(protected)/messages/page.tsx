import { auth } from '@/auth'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ROUTES } from '@repo/shared'
import Link from 'next/link'
import { redirect } from 'next/navigation'

export default async function MessagesPage() {
  const session = await auth()
  if (!session?.user) {
    redirect(`${ROUTES.login}?callbackUrl=${encodeURIComponent(ROUTES.messages)}`)
  }

  return (
    <div className="mx-auto max-w-lg">
      <Card>
        <CardHeader>
          <CardTitle>消息中心</CardTitle>
          <CardDescription>站内消息与通知将在此集中展示</CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          <p>暂无消息。系统公告可在具备权限时于管理端查看。</p>
          <p className="mt-4">
            <Link
              href={ROUTES.products}
              className="text-primary underline-offset-4 hover:underline"
            >
              返回商品
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
