import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { api } from '@/lib/trpc/server'
import { formatPrice } from '@/lib/utils'
import { ArrowLeft, Calendar, CheckCircle2, CreditCard, Package } from 'lucide-react'
import Link from 'next/link'

const statusLabels: Record<string, string> = {
  PENDING: '待支付',
  PAID: '已支付',
  COMPLETED: '已完成',
  CANCELLED: '已取消',
}

const statusColors: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  PAID: 'bg-blue-100 text-blue-800',
  COMPLETED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-gray-100 text-gray-800',
}

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const order = await (await api()).order.get.query({ id })

  return (
    <div className="container mx-auto py-8">
      <Button variant="ghost" asChild className="mb-6">
        <Link href="/orders">
          <ArrowLeft className="mr-2" />
          返回订单列表
        </Link>
      </Button>

      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold">订单详情</h1>
            <p className="text-muted-foreground mt-1">订单号: {order.orderNo}</p>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-sm font-medium ${statusColors[order.status]}`}
          >
            {statusLabels[order.status]}
          </span>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Package className="w-5 h-5" />
              商品信息
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Link href={`/products/${order.product.id}`} className="flex items-center gap-4">
              {order.product.imageUrl ? (
                <div className="w-24 h-24 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                  <img
                    src={order.product.imageUrl}
                    alt={order.product.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="w-24 h-24 rounded-lg bg-muted flex-shrink-0 flex items-center justify-center">
                  <Package className="w-8 h-8 text-muted-foreground" />
                </div>
              )}
              <div className="flex-1">
                <h3 className="font-semibold text-lg">{order.product.name}</h3>
                <p className="text-muted-foreground mt-1">{order.product.description}</p>
                <div className="flex items-center justify-between mt-4">
                  <span className="text-muted-foreground">数量: {order.quantity}</span>
                  <span className="font-semibold">{formatPrice(order.product.price)}</span>
                </div>
              </div>
            </Link>
          </CardContent>
        </Card>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <CreditCard className="w-5 h-5" />
              支付信息
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span className="text-muted-foreground">商品金额</span>
                <span>{formatPrice(order.product.price * order.quantity)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">运费</span>
                <span>免运费</span>
              </div>
              <div className="border-t border-border pt-4 flex justify-between">
                <span className="font-semibold">订单总额</span>
                <span className="text-xl font-bold text-primary">
                  {formatPrice(order.totalAmount)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              订单时间
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">创建时间</span>
                <span>{new Date(order.createdAt).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">更新时间</span>
                <span>{new Date(order.updatedAt).toLocaleString()}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {order.status === 'PENDING' && (
          <div className="text-center py-8 bg-yellow-50 rounded-lg">
            <div className="flex items-center justify-center gap-2 text-yellow-700 mb-4">
              <CreditCard className="w-6 h-6" />
              <span className="font-semibold">订单待支付</span>
            </div>
            <Button className="mx-auto">立即支付</Button>
          </div>
        )}

        {order.status === 'COMPLETED' && (
          <div className="text-center py-8 bg-green-50 rounded-lg">
            <div className="flex items-center justify-center gap-2 text-green-700 mb-4">
              <CheckCircle2 className="w-6 h-6" />
              <span className="font-semibold">订单已完成</span>
            </div>
            <p className="text-muted-foreground">感谢您的购买！</p>
          </div>
        )}
      </div>
    </div>
  )
}
