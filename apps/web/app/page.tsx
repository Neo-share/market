import { auth } from '@/auth'
import { Button } from '@/components/ui/button'
import { ROUTES } from '@repo/shared'
import Link from 'next/link'
import { redirect } from 'next/navigation'

export default async function HomePage() {
  const session = await auth()
  if (session?.user) {
    redirect(ROUTES.products)
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center px-6 text-center">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">学习平台</h1>
      <p className="mt-4 max-w-xl text-muted-foreground">
        浏览课程商品、下单购买，登录后管理订单与个人资料。
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center">
        <Link href={ROUTES.login} className="mr-3 mb-3">
          <Button size="lg">登录</Button>
        </Link>
        <Link href={ROUTES.register} className="mb-3">
          <Button size="lg" variant="outline">
            注册
          </Button>
        </Link>
      </div>
    </main>
  )
}
