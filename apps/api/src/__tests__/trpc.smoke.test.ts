import { describe, expect, it } from 'vitest'
import { appRouter } from '../trpc/root'

describe('appRouter shape', () => {
  it('exposes user and system routers', () => {
    const defs = appRouter._def.procedures as Record<string, unknown>
    const names = Object.keys(defs)
    const flat = names.length > 0 ? names : Object.keys(appRouter._def.record ?? {})
    expect(flat.length).toBeGreaterThan(0)
  })

  it('has expected nested keys', () => {
    const record = appRouter._def.record as Record<string, unknown>
    expect(record).toHaveProperty('user')
    expect(record).toHaveProperty('system')
    expect(record).toHaveProperty('product')
    expect(record).toHaveProperty('order')
  })
})
