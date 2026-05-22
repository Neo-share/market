import { buildApp } from './app'
import { env } from './config/env'

async function main() {
  const app = await buildApp()
  try {
    await app.listen({ host: '0.0.0.0', port: env.API_PORT })
    app.log.info(`api listening on :${env.API_PORT}`)
  } catch (err) {
    app.log.error(err, 'failed to start api')
    process.exit(1)
  }

  const shutdown = async (signal: string) => {
    app.log.info({ signal }, 'shutting down api')
    try {
      await app.close()
    } finally {
      process.exit(0)
    }
  }
  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
