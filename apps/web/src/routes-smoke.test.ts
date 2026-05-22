import { ROUTES } from '@repo/shared'
import { describe, expect, it } from 'vitest'

describe('web route constants', () => {
  it('uses products as default protected landing', () => {
    expect(ROUTES.products).toBe('/products')
  })
})
