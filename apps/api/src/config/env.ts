import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { config } from 'dotenv'
import { z } from 'zod'

/**
 * 开发时从仓库根 `.env` 注入变量，且 override: true，避免 Shell/IDE 里残留的旧变量
 * 盖过项目配置。生产 NODE_ENV=production 不读文件；Vitest 由 setup 控制变量。
 */
const skipRepoDotenvFile =
  process.env.VITEST === 'true' ||
  process.env.NODE_ENV === 'test' ||
  process.env.NODE_ENV === 'production'

if (!skipRepoDotenvFile) {
  const repoEnvPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../.env')
  config({ path: repoEnvPath, override: true })
}

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().positive().default(3001),
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url().default('redis://localhost:6379'),

  AUTH_SECRET: z.string().min(16, 'AUTH_SECRET must be at least 16 characters'),
  AUTH_URL: z.string().url().default('http://localhost:3000'),
})

const parsed = EnvSchema.safeParse(process.env)
if (!parsed.success) {
  console.error('[api] invalid environment variables:')
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join('.')}: ${issue.message}`)
  }
  process.exit(1)
}

export const env = parsed.data
export type Env = typeof env
