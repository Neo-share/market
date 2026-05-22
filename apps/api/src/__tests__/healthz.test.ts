import { describe, expect, it } from 'vitest'
import { buildApp } from '../app'

describe('healthz route', () => {
  it('returns 200 with service metadata', async () => {
    const app = await buildApp()
    const response = await app.inject({
      method: 'GET',
      url: '/healthz',
    })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toEqual({ ok: true, service: 'api' })

    await app.close()
  })
})
