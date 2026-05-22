'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { trpc } from '@/lib/trpc/shared'
import { type OrderStatus, ROUTES } from '@repo/shared'
import Link from 'next/link'
import { useState } from 'react'

const PAGE_SIZE = 20

function formatPrice(price: number): string {
  return `¥${(price / 100).toFixed(2)}`
}

function getStatusLabel(status: OrderStatus): string {
  const labels: Record<OrderStatus, string> = {
    PENDING: '待支付',
    PAID: '已支付',
    COMPLETED: '已完成',
    CANCELLED: '已取消',
  }
  return labels[status]
}

function getStatusClass(status: OrderStatus): string {
  const classes: Record<OrderStatus, string> = {
    PENDING: 'bg-yellow-100 text-yellow-800',
    PAID: 'bg-blue-100 text-blue-800',
    COMPLETED: 'bg-green-100 text-green-800',
    CANCELLED: 'bg-gray-100 text-gray-600',
  }
  return classes[status]
}

export default function AdminOrdersPage() {
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('')

  const listQuery = trpc.order.listForAdmin.useQuery({
    page,
    pageSize: PAGE_SIZE,
    status: statusFilter || undefined,
  })

  const orderList = listQuery.data
  const totalPages = orderList ? Math.ceil(orderList.total / PAGE_SIZE) : 1
  const canPrev = page > 1
  const canNext = orderList ? page < totalPages : false

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">订单管理</h1>
          <p className="mt-1 text-sm text-muted-foreground">查看所有用户的订单记录</p>
        </div>
        <Link href={ROUTES.admin} className="text-sm font-medium underline underline-offset-4">
          返回工作台
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>订单列表</CardTitle>
          <CardDescription>
            {orderList && `共 ${orderList.total} 笔订单 · 第 ${page} / ${totalPages} 页`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium">状态筛选：</span>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as OrderStatus | '')
                  setPage(1)
                }}
                className="h-9 rounded-md border border-border px-3 text-sm"
              >
                <option value="">全部</option>
                <option value="PENDING">待支付</option>
                <option value="PAID">已支付</option>
                <option value="COMPLETED">已完成</option>
                <option value="CANCELLED">已取消</option>
              </select>
            </div>
          </div>

          {listQuery.isLoading && <p className="text-muted-foreground">加载中…</p>}
          {listQuery.error && (
            <div className="text-destructive">
              <p>加载失败：{listQuery.error.message}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                需要具备权限 <span className="font-mono">order:list_all</span>
              </p>
            </div>
          )}

          {orderList && orderList.items.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="pb-2 pr-4 font-medium">订单号</th>
                    <th className="pb-2 pr-4 font-medium">用户ID</th>
                    <th className="pb-2 pr-4 font-medium">商品名称</th>
                    <th className="pb-2 pr-4 font-medium">数量</th>
                    <th className="pb-2 pr-4 font-medium">总金额</th>
                    <th className="pb-2 pr-4 font-medium">状态</th>
                    <th className="pb-2 font-medium">创建时间</th>
                  </tr>
                </thead>
                <tbody>
                  {orderList.items.map((order) => (
                    <tr key={order.id} className="border-b border-border last:border-0">
                      <td className="py-3 pr-4 font-mono text-xs">{order.orderNo}</td>
                      <td className="py-3 pr-4 font-mono text-xs">{order.userId}</td>
                      <td className="py-3 pr-4">{order.product.name}</td>
                      <td className="py-3 pr-4">{order.quantity}</td>
                      <td className="py-3 pr-4 font-semibold">{formatPrice(order.totalAmount)}</td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${getStatusClass(order.status)}`}
                        >
                          {getStatusLabel(order.status)}
                        </span>
                      </td>
                      <td className="py-3 text-muted-foreground">
                        {new Date(order.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {orderList && orderList.items.length === 0 && (
            <p className="mt-4 text-muted-foreground">暂无订单</p>
          )}

          <div className="mt-6 flex items-center justify-between">
            <button
              type="button"
              className="rounded-md border border-border bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50"
              disabled={!canPrev || listQuery.isFetching}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              上一页
            </button>
            <button
              type="button"
              className="rounded-md border border-border bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-50"
              disabled={!canNext || listQuery.isFetching}
              onClick={() => setPage((p) => p + 1)}
            >
              下一页
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
