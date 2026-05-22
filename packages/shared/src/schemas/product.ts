import { z } from 'zod'

export const ProductStatusSchema = z.enum(['ACTIVE', 'INACTIVE'])
export type ProductStatus = z.infer<typeof ProductStatusSchema>

export const ProductSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  price: z.number().int().positive(),
  imageUrl: z.string().url().optional().nullable(),
  category: z.string(),
  /** 可售库存（件） */
  stock: z.number().int().min(0),
  status: ProductStatusSchema,
  createdAt: z.date(),
  updatedAt: z.date(),
})
export type Product = z.infer<typeof ProductSchema>

export const ProductListInputSchema = z.object({
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(10),
  category: z.string().optional(),
})
export type ProductListInput = z.infer<typeof ProductListInputSchema>

export const AdminProductListInputSchema = ProductListInputSchema.extend({
  status: ProductStatusSchema.optional(),
})
export type AdminProductListInput = z.infer<typeof AdminProductListInputSchema>

export const UpdateProductStatusInputSchema = z.object({
  id: z.string().min(1),
  status: ProductStatusSchema,
})
export type UpdateProductStatusInput = z.infer<typeof UpdateProductStatusInputSchema>

export const ProductListOutputSchema = z.object({
  items: z.array(ProductSchema),
  total: z.number().int().min(0),
  page: z.number().int().min(1),
  pageSize: z.number().int().min(1),
})
export type ProductListOutput = z.infer<typeof ProductListOutputSchema>

export const ProductIdInputSchema = z.object({
  id: z.string().min(1),
})
export type ProductIdInput = z.infer<typeof ProductIdInputSchema>

export const CreateProductInputSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(5000),
  price: z.number().int().positive(),
  imageUrl: z.string().url().optional(),
  category: z.string().min(1).max(100),
  stock: z.number().int().min(0).default(0),
})
export type CreateProductInput = z.infer<typeof CreateProductInputSchema>

export const UpdateProductInputSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(5000).optional(),
  price: z.number().int().positive().optional(),
  imageUrl: z.string().url().optional(),
  category: z.string().min(1).max(100).optional(),
  stock: z.number().int().min(0).optional(),
  status: ProductStatusSchema.optional(),
})
export type UpdateProductInput = z.infer<typeof UpdateProductInputSchema>
