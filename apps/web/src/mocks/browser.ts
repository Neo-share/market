/**
 * 浏览器端 MSW Service Worker 入口（类型3并行开发时启用）。
 *
 * 在 Next.js 中启用方式：
 *   1. npx msw init public/ --save
 *   2. 在 app/layout.tsx（或顶层 Provider）中条件启动：
 *      if (process.env.NODE_ENV === 'development') {
 *        const { worker } = await import('@/src/mocks/browser')
 *        await worker.start({ onUnhandledRequest: 'bypass' })
 *      }
 */
import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'

export const worker = setupWorker(...handlers)
