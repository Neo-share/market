import { auth } from '@/auth'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ROUTES } from '@repo/shared'
import Link from 'next/link'
import { redirect } from 'next/navigation'

export default async function AccountPage() {
  const session = await auth()
  if (!session?.user) {
    redirect(`${ROUTES.login}?callbackUrl=${encodeURIComponent(ROUTES.account)}`)
  }

  return (
    <div className="mx-auto max-w-lg">
      <Card>
        <CardHeader>
          <CardTitle>个人中心</CardTitle>
          <CardDescription>当前登录账户信息</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div>
            <p className="text-muted-foreground">邮箱</p>
            <p className="mt-1 font-medium text-foreground">{session.user.email ?? '—'}</p>
          </div>
          <p className="text-muted-foreground">
            更多资料与安全设置可在后续版本接入；返回{' '}
            <Link
              href={ROUTES.products}
              className="text-primary underline-offset-4 hover:underline"
            >
              商品列表
            </Link>
            。
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
