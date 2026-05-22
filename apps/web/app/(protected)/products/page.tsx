import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { api } from '@/lib/trpc/server'
import { formatPrice } from '@/lib/utils'
import Link from 'next/link'

export default async function ProductsPage() {
  const { items: products } = await (await api()).product.list.query({ page: 1, pageSize: 20 })

  return (
    <div className="container mx-auto py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">商品列表</h1>
          <p className="text-muted-foreground mt-1">浏览我们的课程商品</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map((product) => (
          <Card key={product.id} className="cursor-pointer hover:shadow-md transition-shadow">
            <CardHeader className="pb-2">
              {product.imageUrl && (
                <div className="aspect-video rounded-md overflow-hidden mb-4 bg-muted">
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <CardTitle className="text-base">{product.name}</CardTitle>
              <CardDescription className="line-clamp-2">{product.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <span className="text-lg font-bold text-primary">{formatPrice(product.price)}</span>
                <Button asChild size="sm">
                  <Link href={`/products/${product.id}`}>查看详情</Link>
                </Button>
              </div>
              <div className="mt-2 text-xs text-muted-foreground">分类: {product.category}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {products.length === 0 && (
        <div className="text-center py-16">
          <p className="text-muted-foreground">暂无商品</p>
        </div>
      )}
    </div>
  )
}
