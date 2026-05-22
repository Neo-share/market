import {
  AdminProductListInputSchema,
  CreateProductInputSchema,
  ProductIdInputSchema,
  ProductListInputSchema,
  ProductListOutputSchema,
  ProductSchema,
  RBAC_PERMISSION_CODES,
  UpdateProductInputSchema,
  UpdateProductStatusInputSchema,
} from '@repo/shared'
import { permissionProcedure, publicProcedure, router } from '../../trpc/trpc'
import {
  createProduct,
  deleteProduct,
  getProductById,
  listProducts,
  listProductsForAdmin,
  updateProduct,
  updateProductStatus,
} from './product.service'

export const productRouter = router({
  list: publicProcedure
    .input(ProductListInputSchema)
    .output(ProductListOutputSchema)
    .query(async ({ input }) => {
      return listProducts(input)
    }),

  get: publicProcedure
    .input(ProductIdInputSchema)
    .output(ProductSchema)
    .query(async ({ input }) => {
      return getProductById(input.id)
    }),

  create: permissionProcedure(RBAC_PERMISSION_CODES.PRODUCT_CREATE)
    .input(CreateProductInputSchema)
    .output(ProductSchema)
    .mutation(async ({ input }) => {
      return createProduct(input)
    }),

  update: permissionProcedure(RBAC_PERMISSION_CODES.PRODUCT_UPDATE)
    .input(UpdateProductInputSchema)
    .output(ProductSchema)
    .mutation(async ({ input }) => {
      return updateProduct(input)
    }),

  delete: permissionProcedure(RBAC_PERMISSION_CODES.PRODUCT_DELETE)
    .input(ProductIdInputSchema)
    .mutation(async ({ input }) => {
      await deleteProduct(input.id)
      return { success: true }
    }),

  listForAdmin: permissionProcedure(RBAC_PERMISSION_CODES.PRODUCT_LIST_ALL)
    .input(AdminProductListInputSchema)
    .output(ProductListOutputSchema)
    .query(async ({ input }) => {
      return listProductsForAdmin(input)
    }),

  updateStatus: permissionProcedure(RBAC_PERMISSION_CODES.PRODUCT_UPDATE)
    .input(UpdateProductStatusInputSchema)
    .output(ProductSchema)
    .mutation(async ({ input }) => {
      return updateProductStatus(input.id, input.status)
    }),
})
