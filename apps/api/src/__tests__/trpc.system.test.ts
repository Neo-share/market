import { prisma } from '@repo/db'
import { RBAC_PERMISSION_CODES } from '@repo/shared'
import { createCallerFactory } from '@trpc/server/unstable-core-do-not-import'
import { describe, expect, it } from 'vitest'
import type { TrpcContext } from '../trpc/context'
import { appRouter } from '../trpc/root'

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

describe('tRPC system（鉴权边界，不依赖库内数据）', () => {
  it('system.listDepts 未登录抛 UNAUTHORIZED', async () => {
    const caller = createCaller(baseCtx())
    await expect(caller.system.listDepts({})).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
    })
  })

  it('system.listDepts 无部门权限抛 FORBIDDEN', async () => {
    const caller = createCaller(
      baseCtx({
        user: {
          id: 'u1',
          email: 'user@example.com',
          name: null,
          image: null,
          roleCodes: ['student'],
          permissionCodes: [],
        },
      }),
    )
    await expect(caller.system.listDepts({})).rejects.toMatchObject({
      code: 'FORBIDDEN',
      message: `Missing permission: ${RBAC_PERMISSION_CODES.DEPT_LIST}`,
    })
  })
})
