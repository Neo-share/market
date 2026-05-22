import { auth } from '@/auth'
import type { inferAsyncReturnType } from '@trpc/server'

export async function createTRPCContext() {
  const session = await auth()

  return {
    user: session?.user ?? null,
  }
}

export type TRPCContext = inferAsyncReturnType<typeof createTRPCContext>
