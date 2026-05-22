import 'server-only'
import type { AppRouter } from '@repo/trpc'
import { createTRPCProxyClient, httpBatchLink } from '@trpc/client'
import { headers } from 'next/headers'
import superjson from 'superjson'

/**
 * RSC/Server Action 中调用后端 API 的 helper。
 * 直接打 API_INTERNAL_URL（绕过 nginx/rewrites），并把 cookie 透传过去。
 */
export async function api() {
  const h = await headers()
  const cookie = h.get('cookie') ?? ''
  const apiUrl = process.env.API_INTERNAL_URL ?? 'http://localhost:3001'

  return createTRPCProxyClient<AppRouter>({
    links: [
      httpBatchLink({
        url: `${apiUrl}/trpc`,
        transformer: superjson,
        headers: () => ({ cookie }),
      }),
    ],
  })
}
