import { auth } from '@/auth'
import { ProtectedShell } from '@/components/protected-shell'
import { safeAppCallbackUrl } from '@/lib/safe-callback-url'
import { ROUTES } from '@repo/shared'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'

export default async function ProtectedLayout({ children }: { children: ReactNode }) {
  const session = await auth()
  const pathname = (await headers()).get('x-pathname') ?? ROUTES.products
  if (!session?.user) {
    const callbackUrl = safeAppCallbackUrl(pathname, ROUTES.products)
    redirect(`${ROUTES.login}?callbackUrl=${encodeURIComponent(callbackUrl)}`)
  }

  return (
    <ProtectedShell email={session.user.email ?? ''} image={session.user.image}>
      {children}
    </ProtectedShell>
  )
}
