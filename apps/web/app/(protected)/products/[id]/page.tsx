import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { api } from '@/lib/trpc/server'
import { formatPrice } from '@/lib/utils'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { BuyButton } from './BuyButton'

export default async function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const product = await (await api()).product.get.query({ id })

  return (
    <div className="container mx-auto py-8">
      <Button variant="ghost" asChild className="mb-6">
        <Link href="/products">
          <ArrowLeft className="mr-2" />
          返回商品列表
        </Link>
      </Button>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="aspect-video rounded-lg overflow-hidden bg-muted">
          {product.imageUrl ? (
            <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
              暂无图片
            </div>
          )}
        </div>

        <div>
          <h1 className="text-2xl font-bold mb-2">{product.name}</h1>
          <p className="text-muted-foreground mb-4">{product.category}</p>

          <div className="text-3xl font-bold text-primary mb-2">{formatPrice(product.price)}</div>
          <p className="text-sm text-muted-foreground mb-6">
            剩余库存：<span className="font-medium text-foreground">{product.stock}</span> 件
          </p>

          <Card className="mb-6">
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-2">商品描述</h3>
              <p className="text-muted-foreground whitespace-pre-wrap">{product.description}</p>
            </CardContent>
          </Card>

          <BuyButton productId={product.id} stock={product.stock} />
        </div>
      </div>
    </div>
  )
}
