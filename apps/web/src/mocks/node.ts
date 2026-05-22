/**
 * Node 端 MSW server（Vitest 集成测试使用）。
 *
 * 在测试 setup 文件中引入：
 *   import { server } from '@/src/mocks/node'
 *   beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
 *   afterEach(() => server.resetHandlers())
 *   afterAll(() => server.close())
 */
import { setupServer } from 'msw/node'
import { handlers } from './handlers'

export const server = setupServer(...handlers)
