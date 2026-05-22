import { ROUTES } from '@repo/shared'
import { describe, expect, it } from 'vitest'

describe('admin route constants', () => {
  it('exposes admin console routes for the learning platform', () => {
    expect(ROUTES.admin).toBe('/admin')
    expect(ROUTES.adminUsers).toBe('/admin/users')
    expect(ROUTES.products).toBe('/products')
  })
})
