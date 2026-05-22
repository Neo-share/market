import { describe, expect, it } from 'vitest'
import { ROUTES } from './constants/index'

describe('shared routes', () => {
  it('exposes product routes for the learning platform', () => {
    expect(ROUTES.products).toBe('/products')
    expect(ROUTES.orders).toBe('/orders')
  })
})
