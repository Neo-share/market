import { orderRouter } from '../modules/order/order.router'
import { productRouter } from '../modules/product/product.router'
import { rbacRouter } from '../modules/rbac/rbac.router'
import { systemRouter } from '../modules/system/system.router'
import { userRouter } from '../modules/user/user.router'
import { router } from './trpc'

export const appRouter = router({
  user: userRouter,
  rbac: rbacRouter,
  system: systemRouter,
  product: productRouter,
  order: orderRouter,
})

export type AppRouter = typeof appRouter
