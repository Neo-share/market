import {
  CreateOrderInputSchema,
  OrderIdInputSchema,
  OrderListInputSchema,
  OrderListOutputSchema,
  OrderSchema,
  RBAC_PERMISSION_CODES,
  UpdateOrderStatusInputSchema,
} from '@repo/shared'
import { permissionProcedure, protectedProcedure, router } from '../../trpc/trpc'
import {
  createOrder,
  getOrderById,
  listOrders,
  listOrdersForAdmin,
  updateOrderStatus,
} from './order.service'

export const orderRouter = router({
  list: protectedProcedure
    .input(OrderListInputSchema)
    .output(OrderListOutputSchema)
    .query(async ({ ctx, input }) => {
      return listOrders(ctx.user.id, input)
    }),

  get: protectedProcedure
    .input(OrderIdInputSchema)
    .output(OrderSchema)
    .query(async ({ ctx, input }) => {
      return getOrderById(ctx.user.id, input.id)
    }),

  create: protectedProcedure
    .input(CreateOrderInputSchema)
    .output(OrderSchema)
    .mutation(async ({ ctx, input }) => {
      return createOrder(ctx.user.id, input)
    }),

  updateStatus: protectedProcedure
    .input(UpdateOrderStatusInputSchema)
    .output(OrderSchema)
    .mutation(async ({ ctx, input }) => {
      return updateOrderStatus(ctx.user.id, input.id, input.status)
    }),

  listForAdmin: permissionProcedure(RBAC_PERMISSION_CODES.ORDER_LIST_ALL)
    .input(OrderListInputSchema)
    .output(OrderListOutputSchema)
    .query(async ({ input }) => {
      return listOrdersForAdmin(input)
    }),
})
