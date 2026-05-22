import { z } from 'zod'
import { ProductSchema } from './product'

export const OrderStatusSchema = z.enum(['PENDING', 'PAID', 'COMPLETED', 'CANCELLED'])
export type OrderStatus = z.infer<typeof OrderStatusSchema>

export const OrderSchema = z.object({
  id: z.string(),
  /** 对外展示订单号，格式 ORD + YYYYMMDD + 6 位随机段 */
  orderNo: z.string(),
  userId: z.string(),
  productId: z.string(),
  product: ProductSchema,
  quantity: z.number().int().positive(),
  totalAmount: z.number().int().positive(),
  status: OrderStatusSchema,
  createdAt: z.date(),
  updatedAt: z.date(),
})
export type Order = z.infer<typeof OrderSchema>

export const OrderListInputSchema = z.object({
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(10),
  status: OrderStatusSchema.optional(),
})
export type OrderListInput = z.infer<typeof OrderListInputSchema>

export const OrderListOutputSchema = z.object({
  items: z.array(OrderSchema),
  total: z.number().int().min(0),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
})
export type OrderListOutput = z.infer<typeof OrderListOutputSchema>

export const OrderIdInputSchema = z.object({
  id: z.string().min(1),
})
export type OrderIdInput = z.infer<typeof OrderIdInputSchema>

export const CreateOrderInputSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().positive().default(1),
})
export type CreateOrderInput = z.infer<typeof CreateOrderInputSchema>

export const UpdateOrderStatusInputSchema = z.object({
  id: z.string().min(1),
  status: OrderStatusSchema,
})
export type UpdateOrderStatusInput = z.infer<typeof UpdateOrderStatusInputSchema>
