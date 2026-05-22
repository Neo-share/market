import { logger } from './logger'

/**
 * Worker 占位进程：英语口语/转写能力已移除，保留包结构以便后续扩展其他异步任务。
 */
logger.info('worker idle — no background jobs configured')

const shutdown = (signal: string) => {
  logger.info({ signal }, 'shutting down worker')
  process.exit(0)
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
