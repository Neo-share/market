import { prisma } from '@repo/db'
import type { CreateFastifyContextOptions } from '@trpc/server/adapters/fastify'
import type { AuthedUser } from '../plugins/auth'

export interface TrpcContext {
  user: AuthedUser | null
  prisma: typeof prisma
  log: CreateFastifyContextOptions['req']['log']
  reqIp: string
}

export function createContext({ req }: CreateFastifyContextOptions): TrpcContext {
  return {
    user: req.user,
    prisma,
    log: req.log,
    reqIp: req.ip,
  }
}

export type Context = Awaited<ReturnType<typeof createContext>>
