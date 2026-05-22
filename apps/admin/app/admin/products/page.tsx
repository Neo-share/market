'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { trpc } from '@/lib/trpc/shared'
import { zodResolver } from '@hookform/resolvers/zod'
import { type Product, type ProductStatus, ROUTES } from '@repo/shared'
import Link from 'next/link'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'

const PAGE_SIZE = 20

const productFormSchema = z.object({
  name: z.string().min(1, '商品名称不能为空').max(100),
  description: z.string().min(1, '商品描述不能为空').max(500),
  price: z.number().min(1, '价格必须大于0'),
  category: z.string().min(1, '分类不能为空'),
  imageUrl: z.string().optional(),
  stock: z.number().int().min(0, '库存不能为负数'),
  status: z.enum(['ACTIVE', 'INACTIVE']),
})

type ProductFormData = z.infer<typeof productFormSchema>

function formatPrice(price: number): string {
  return `¥${(price / 100).toFixed(2)}`
}

export default function AdminProductsPage() {
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<ProductStatus | ''>('')
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)

  const listQuery = trpc.product.listForAdmin.useQuery({
    page,
    pageSize: PAGE_SIZE,
    status: statusFilter || undefined,
  })

  const createMut = trpc.product.create.useMutation()
  const updateMut = trpc.product.update.useMutation()
  const deleteMut = trpc.product.delete.useMutation()
  const updateStatusMut = trpc.product.updateStatus.useMutation()

  const productList = listQuery.data
  const totalPages = productList ? Math.ceil(productList.total / PAGE_SIZE) : 1
  const canPrev = page > 1
  const canNext = productList ? page < totalPages : false

  const createForm = useForm<ProductFormData>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: '',
      description: '',
      price: 0,
      category: '',
      imageUrl: '',
      stock: 0,
      status: 'ACTIVE',
    },
  })

  const editForm = useForm<ProductFormData>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: '',
      description: '',
      price: 0,
      category: '',
      imageUrl: '',
      stock: 0,
      status: 'ACTIVE',
    },
  })

  const handleCreate = async (data: ProductFormData) => {
    await createMut.mutateAsync({
      ...data,
      price: data.price * 100,
    })
    toast.success('商品创建成功')
    setIsCreateModalOpen(false)
    createForm.reset()
    void listQuery.refetch()
  }

  const handleEdit = async (data: ProductFormData) => {
    if (!selectedProduct) return
    await updateMut.mutateAsync({
      id: selectedProduct.id,
      ...data,
      price: data.price * 100,
    })
    toast.success('商品更新成功')
    setSelectedProduct(null)
    editForm.reset()
    void listQuery.refetch()
  }

  const handleDelete = (productId: string, productName: string) => {
    if (confirm(`确定要删除商品「${productName}」吗？`)) {
      deleteMut.mutate(
        { id: productId },
        {
          onSuccess: () => {
            toast.success('商品删除成功')
            void listQuery.refetch()
          },
          onError: (e) => {
            toast.error(e.message || '删除失败')
          },
        },
      )
    }
  }

  const handleStatusToggle = (product: Product) => {
    const newStatus = product.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
    updateStatusMut.mutate(
      { id: product.id, status: newStatus },
      {
        onSuccess: () => {
          toast.success(`商品已${newStatus === 'ACTIVE' ? '上架' : '下架'}`)
          void listQuery.refetch()
        },
        onError: (e) => {
          toast.error(e.message || '操作失败')
        },
      },
    )
  }

  const handleEditClick = (product: Product) => {
    setSelectedProduct(product)
    editForm.reset({
      name: product.name,
      description: product.description,
      price: product.price / 100,
      category: product.category,
      imageUrl: product.imageUrl || '',
      stock: product.stock,
      status: product.status,
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">商品管理</h1>
          <p className="mt-1 text-sm text-muted-foreground">管理商品的增删改查</p>
        </div>
        <div className="flex items-center space-x-3">
          <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
            <DialogTrigger asChild>
              <Button type="button">添加商品</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>添加商品</DialogTitle>
                <DialogDescription>填写商品信息并保存</DialogDescription>
              </DialogHeader>
              <Form {...createForm}>
                <form onSubmit={createForm.handleSubmit(handleCreate)} className="space-y-4">
                  <FormField
                    control={createForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>商品名称</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="请输入商品名称" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={createForm.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>商品描述</FormLabel>
                        <FormControl>
                          <Textarea {...field} placeholder="请输入商品描述" rows={3} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={createForm.control}
                    name="price"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>价格（元）</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="请输入价格"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={createForm.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>分类</FormLabel>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="请选择分类" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="课程">课程</SelectItem>
                            <SelectItem value="套餐">套餐</SelectItem>
                            <SelectItem value="服务">服务</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={createForm.control}
                    name="imageUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>图片链接（可选）</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="请输入图片URL" />
                        </FormControl>
                        <FormDescription>商品展示图片的链接地址</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={createForm.control}
                    name="stock"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>库存（件）</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="number"
                            min="0"
                            step="1"
                            placeholder="请输入库存数量"
                            onChange={(e) => field.onChange(Number(e.target.value))}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={createForm.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>状态</FormLabel>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="ACTIVE">上架</SelectItem>
                            <SelectItem value="INACTIVE">下架</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <DialogFooter className="gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsCreateModalOpen(false)}
                    >
                      取消
                    </Button>
                    <Button type="submit" disabled={createForm.formState.isSubmitting}>
                      {createForm.formState.isSubmitting ? '保存中...' : '保存'}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
          <Link href={ROUTES.admin} className="text-sm font-medium underline underline-offset-4">
            返回工作台
          </Link>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>商品列表</CardTitle>
          <CardDescription>
            {productList && `共 ${productList.total} 件商品 · 第 ${page} / ${totalPages} 页`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium">状态筛选：</span>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as ProductStatus | '')
                  setPage(1)
                }}
                className="h-9 rounded-md border border-border px-3 text-sm"
              >
                <option value="">全部</option>
                <option value="ACTIVE">上架</option>
                <option value="INACTIVE">下架</option>
              </select>
            </div>
          </div>

          {listQuery.isLoading && <p className="text-muted-foreground">加载中…</p>}
          {listQuery.error && (
            <div className="text-destructive">
              <p>加载失败：{listQuery.error.message}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                需要具备权限 <span className="font-mono">product:list_all</span>
              </p>
            </div>
          )}

          {productList && productList.items.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="pb-2 pr-4 font-medium">商品名称</th>
                    <th className="pb-2 pr-4 font-medium">分类</th>
                    <th className="pb-2 pr-4 font-medium">价格</th>
                    <th className="pb-2 pr-4 font-medium">库存</th>
                    <th className="pb-2 pr-4 font-medium">状态</th>
                    <th className="pb-2 pr-4 font-medium">创建时间</th>
                    <th className="pb-2 font-medium">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {productList.items.map((product) => (
                    <tr key={product.id} className="border-b border-border last:border-0">
                      <td className="py-3 pr-4">
                        <div className="font-medium">{product.name}</div>
                        <div className="line-clamp-1 text-xs text-muted-foreground">
                          {product.description}
                        </div>
                      </td>
                      <td className="py-3 pr-4">{product.category}</td>
                      <td className="py-3 pr-4 font-semibold">{formatPrice(product.price)}</td>
                      <td className="py-3 pr-4">{product.stock}</td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${
                            product.status === 'ACTIVE'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {product.status === 'ACTIVE' ? '上架' : '下架'}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-muted-foreground">
                        {new Date(product.createdAt).toLocaleString()}
                      </td>
                      <td className="py-3">
                        <div className="flex items-center space-x-2">
                          <Dialog
                            open={selectedProduct?.id === product.id}
                            onOpenChange={(open) => !open && setSelectedProduct(null)}
                          >
                            <DialogTrigger asChild>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => handleEditClick(product)}
                              >
                                编辑
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-[425px]">
                              <DialogHeader>
                                <DialogTitle>编辑商品</DialogTitle>
                                <DialogDescription>修改商品信息并保存</DialogDescription>
                              </DialogHeader>
                              <Form {...editForm}>
                                <form
                                  onSubmit={editForm.handleSubmit(handleEdit)}
                                  className="space-y-4"
                                >
                                  <FormField
                                    control={editForm.control}
                                    name="name"
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel>商品名称</FormLabel>
                                        <FormControl>
                                          <Input {...field} placeholder="请输入商品名称" />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                  <FormField
                                    control={editForm.control}
                                    name="description"
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel>商品描述</FormLabel>
                                        <FormControl>
                                          <Textarea
                                            {...field}
                                            placeholder="请输入商品描述"
                                            rows={3}
                                          />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                  <FormField
                                    control={editForm.control}
                                    name="price"
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel>价格（元）</FormLabel>
                                        <FormControl>
                                          <Input
                                            {...field}
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            placeholder="请输入价格"
                                          />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                  <FormField
                                    control={editForm.control}
                                    name="category"
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel>分类</FormLabel>
                                        <Select value={field.value} onValueChange={field.onChange}>
                                          <FormControl>
                                            <SelectTrigger>
                                              <SelectValue placeholder="请选择分类" />
                                            </SelectTrigger>
                                          </FormControl>
                                          <SelectContent>
                                            <SelectItem value="课程">课程</SelectItem>
                                            <SelectItem value="套餐">套餐</SelectItem>
                                            <SelectItem value="服务">服务</SelectItem>
                                          </SelectContent>
                                        </Select>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                  <FormField
                                    control={editForm.control}
                                    name="imageUrl"
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel>图片链接（可选）</FormLabel>
                                        <FormControl>
                                          <Input {...field} placeholder="请输入图片URL" />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                  <FormField
                                    control={editForm.control}
                                    name="stock"
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel>库存（件）</FormLabel>
                                        <FormControl>
                                          <Input
                                            {...field}
                                            type="number"
                                            min="0"
                                            step="1"
                                            placeholder="请输入库存数量"
                                            onChange={(e) => field.onChange(Number(e.target.value))}
                                          />
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                  <FormField
                                    control={editForm.control}
                                    name="status"
                                    render={({ field }) => (
                                      <FormItem>
                                        <FormLabel>状态</FormLabel>
                                        <Select value={field.value} onValueChange={field.onChange}>
                                          <FormControl>
                                            <SelectTrigger>
                                              <SelectValue />
                                            </SelectTrigger>
                                          </FormControl>
                                          <SelectContent>
                                            <SelectItem value="ACTIVE">上架</SelectItem>
                                            <SelectItem value="INACTIVE">下架</SelectItem>
                                          </SelectContent>
                                        </Select>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                  <DialogFooter className="gap-3">
                                    <Button
                                      type="button"
                                      variant="outline"
                                      onClick={() => setSelectedProduct(null)}
                                    >
                                      取消
                                    </Button>
                                    <Button
                                      type="submit"
                                      disabled={editForm.formState.isSubmitting}
                                    >
                                      {editForm.formState.isSubmitting ? '保存中...' : '保存'}
                                    </Button>
                                  </DialogFooter>
                                </form>
                              </Form>
                            </DialogContent>
                          </Dialog>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleStatusToggle(product)}
                            disabled={updateStatusMut.isPending}
                            className={
                              product.status === 'ACTIVE'
                                ? 'bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700 border-red-200'
                                : 'bg-green-50 text-green-600 hover:bg-green-100 hover:text-green-700 border-green-200'
                            }
                          >
                            {product.status === 'ACTIVE' ? '下架' : '上架'}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="bg-destructive/10 text-destructive hover:bg-destructive/20 border-destructive/20"
                            onClick={() => handleDelete(product.id, product.name)}
                          >
                            删除
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {productList && productList.items.length === 0 && (
            <p className="mt-4 text-muted-foreground">暂无商品</p>
          )}

          <div className="mt-6 flex items-center justify-between">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!canPrev || listQuery.isFetching}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              上一页
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!canNext || listQuery.isFetching}
              onClick={() => setPage((p) => p + 1)}
            >
              下一页
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
