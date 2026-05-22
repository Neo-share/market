import { beforeEach, describe, expect, it, vi } from 'vitest'
import { generateOrderNo } from '../order-no'
import { createOrder } from '../order.service'

const mockFindUnique = vi.fn()
const mockUpdateMany = vi.fn()
const mockOrderCreate = vi.fn()
const mockTransaction = vi.fn()

vi.mock('@repo/db', () => ({
  prisma: {
    product: { findUnique: (...args: unknown[]) => mockFindUnique(...args) },
    $transaction: (fn: (tx: unknown) => unknown) => mockTransaction(fn),
  },
}))

describe('generateOrderNo', () => {
  it('格式为 ORD + YYYYMMDD + 6 位随机段', () => {
    const orderNo = generateOrderNo(new Date('2026-05-22T10:00:00Z'))
    expect(orderNo).toMatch(/^ORD20260522[A-F0-9]{6}$/)
  })
})

describe('createOrder', () => {
  const activeProduct = {
    id: 'p1',
    name: '测试商品',
    description: 'desc',
    price: 1000,
    imageUrl: null,
    category: '课程',
    stock: 10,
    status: 'ACTIVE' as const,
    createdAt: new Date(),
    updatedAt: new Date(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockTransaction.mockImplementation(async (fn) => {
      const tx = {
        product: { updateMany: mockUpdateMany },
        order: { create: mockOrderCreate },
      }
      return fn(tx)
    })
  })

  it('商品不存在时抛 NOT_FOUND', async () => {
    mockFindUnique.mockResolvedValue(null)
    await expect(createOrder('u1', { productId: 'p1', quantity: 1 })).rejects.toMatchObject({
      code: 'NOT_FOUND',
      message: '商品不存在',
    })
  })

  it('商品已下架时抛 BAD_REQUEST', async () => {
    mockFindUnique.mockResolvedValue({ ...activeProduct, status: 'INACTIVE' })
    await expect(createOrder('u1', { productId: 'p1', quantity: 1 })).rejects.toMatchObject({
      code: 'BAD_REQUEST',
      message: '商品已下架',
    })
  })

  it('库存不足时抛 BAD_REQUEST', async () => {
    mockFindUnique.mockResolvedValue({ ...activeProduct, stock: 0 })
    await expect(createOrder('u1', { productId: 'p1', quantity: 1 })).rejects.toMatchObject({
      code: 'BAD_REQUEST',
      message: '库存不足',
    })
  })

  it('事务内扣库存失败时抛 BAD_REQUEST', async () => {
    mockFindUnique.mockResolvedValue(activeProduct)
    mockUpdateMany.mockResolvedValue({ count: 0 })
    await expect(createOrder('u1', { productId: 'p1', quantity: 1 })).rejects.toMatchObject({
      code: 'BAD_REQUEST',
      message: '库存不足',
    })
  })

  it('成功创建订单并扣减库存', async () => {
    mockFindUnique.mockResolvedValue(activeProduct)
    mockUpdateMany.mockResolvedValue({ count: 1 })
    const createdOrder = {
      id: 'o1',
      orderNo: 'ORD20260522ABC123',
      userId: 'u1',
      productId: 'p1',
      product: activeProduct,
      quantity: 2,
      totalAmount: 2000,
      status: 'PENDING' as const,
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    mockOrderCreate.mockResolvedValue(createdOrder)

    const result = await createOrder('u1', { productId: 'p1', quantity: 2 })

    expect(mockUpdateMany).toHaveBeenCalledWith({
      where: { id: 'p1', status: 'ACTIVE', stock: { gte: 2 } },
      data: { stock: { decrement: 2 } },
    })
    expect(mockOrderCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'u1',
          productId: 'p1',
          quantity: 2,
          totalAmount: 2000,
          orderNo: expect.stringMatching(/^ORD\d{8}[A-F0-9]{6}$/),
        }),
      }),
    )
    expect(result).toEqual(createdOrder)
  })
})
