import type { Prisma } from '@prisma/client'
import { prisma } from '@repo/db'
import type {
  CreateProductInput,
  Product,
  ProductListInput,
  ProductStatus,
  UpdateProductInput,
} from '@repo/shared'
import { TRPCError } from '@trpc/server'

export async function listProducts(
  input: ProductListInput,
): Promise<{ items: Product[]; total: number; page: number; pageSize: number }> {
  const { page, pageSize, category } = input

  const where = {
    status: 'ACTIVE' as ProductStatus,
    ...(category && { category }),
  }

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.product.count({ where }),
  ])

  return { items, total, page, pageSize }
}

export async function getProductById(id: string): Promise<Product> {
  const product = await prisma.product.findUnique({
    where: { id },
  })

  if (!product) {
    throw new TRPCError({ code: 'NOT_FOUND', message: '商品不存在' })
  }

  return product
}

export async function createProduct(input: CreateProductInput): Promise<Product> {
  const product = await prisma.product.create({
    data: input,
  })

  return product
}

export async function updateProduct(input: UpdateProductInput): Promise<Product> {
  const { id, ...data } = input

  const product = await prisma.product.update({
    where: { id },
    data,
  })

  return product
}

export async function deleteProduct(id: string): Promise<void> {
  await prisma.product.delete({
    where: { id },
  })
}

export async function listProductsForAdmin(
  input: ProductListInput & { status?: ProductStatus },
): Promise<{ items: Product[]; total: number; page: number; pageSize: number }> {
  const { page, pageSize, category, status } = input

  const where: Prisma.ProductWhereInput = {
    ...(category && { category }),
    ...(status && { status }),
  }

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.product.count({ where }),
  ])

  return { items, total, page, pageSize }
}

export async function updateProductStatus(id: string, status: ProductStatus): Promise<Product> {
  const product = await prisma.product.update({
    where: { id },
    data: { status },
  })

  return product
}
