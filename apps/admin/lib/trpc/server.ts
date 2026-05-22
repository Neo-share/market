import 'server-only'
import type { AppRouter } from '@repo/trpc'
import { createTRPCProxyClient, httpBatchLink } from '@trpc/client'
import { headers } from 'next/headers'
import superjson from 'superjson'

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
