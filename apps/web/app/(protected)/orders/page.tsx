import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { api } from '@/lib/trpc/server'
import { formatPrice } from '@/lib/utils'
import { Package } from 'lucide-react'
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

export default async function OrdersPage() {
  const { items: orders } = await (await api()).order.list.query({ page: 1, pageSize: 20 })

  return (
    <div className="container mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">我的订单</h1>
        <p className="text-muted-foreground mt-1">查看您的订单历史</p>
      </div>

      <div className="space-y-4">
        {orders.map((order) => (
          <Card key={order.id} className="cursor-pointer hover:shadow-md transition-shadow">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <Package className="w-4 h-4" />
                  订单 {order.orderNo}
                </CardTitle>
                <span
                  className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[order.status]}`}
                >
                  {statusLabels[order.status]}
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                下单时间: {new Date(order.createdAt).toLocaleString()}
              </p>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <Link href={`/products/${order.product.id}`} className="flex items-center gap-4">
                  {order.product.imageUrl && (
                    <div className="w-16 h-16 rounded-md overflow-hidden bg-muted flex-shrink-0">
                      <img
                        src={order.product.imageUrl}
                        alt={order.product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="text-left">
                    <p className="font-medium">{order.product.name}</p>
                    <p className="text-sm text-muted-foreground">数量: {order.quantity}</p>
                  </div>
                </Link>
                <div className="text-right">
                  <p className="text-lg font-bold">{formatPrice(order.totalAmount)}</p>
                  <Link
                    href={`/orders/${order.id}`}
                    className="text-sm text-primary hover:underline"
                  >
                    查看详情
                  </Link>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {orders.length === 0 && (
        <div className="text-center py-16">
          <Package className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">暂无订单</p>
          <Link href="/products" className="text-primary hover:underline mt-2 inline-block">
            去购物
          </Link>
        </div>
      )}
    </div>
  )
}
