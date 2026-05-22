import { prisma } from '@repo/db'
import { createCallerFactory } from '@trpc/server/unstable-core-do-not-import'
import { describe, expect, it } from 'vitest'
import type { TrpcContext } from '../trpc/context'
import { appRouter } from '../trpc/root'

/** 与 Fastify 侧 pino 兼容的最小 log stub，避免 Vitest 引入完整 logger */
function stubLog(): TrpcContext['log'] {
  const noop = () => {}
  return {
    info: noop,
    warn: noop,
    error: noop,
    debug: noop,
    fatal: noop,
    trace: noop,
    silent: noop,
    level: 'silent',
    child: () => stubLog(),
  } as unknown as TrpcContext['log']
}

const createCaller = createCallerFactory()(appRouter)

function baseCtx(overrides: Partial<TrpcContext> = {}): TrpcContext {
  return {
    user: null,
    prisma,
    log: stubLog(),
    reqIp: '127.0.0.1',
    ...overrides,
  }
}

describe('tRPC caller（鉴权边界，不依赖外部服务）', () => {
  it('user.me 未登录返回 null', async () => {
    const caller = createCaller(baseCtx())
    await expect(caller.user.me()).resolves.toBeNull()
  })

  it('user.whoami 未登录抛 UNAUTHORIZED', async () => {
    const caller = createCaller(baseCtx())
    await expect(caller.user.whoami()).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
      message: 'Login required',
    })
  })

  it('rbac.listRoles 未登录抛 UNAUTHORIZED', async () => {
    const caller = createCaller(baseCtx())
    await expect(caller.rbac.listRoles()).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
    })
  })
})
