'use client'

import { Button } from '@/components/ui/button'
import { messageFromUnknown } from '@/lib/error'
import { trpc } from '@/lib/trpc/shared'
import { ShoppingCart } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

interface BuyButtonProps {
  productId: string
  stock: number
}

export function BuyButton({ productId, stock }: BuyButtonProps) {
  const router = useRouter()
  const createOrderMut = trpc.order.create.useMutation({
    onSuccess: () => {
      router.push('/orders')
    },
    onError: (error) => {
      toast.error(messageFromUnknown(error, '购买失败'))
    },
  })

  const handleBuy = () => {
    if (stock <= 0) {
      toast.error('库存不足')
      return
    }
    createOrderMut.mutate({ productId, quantity: 1 })
  }

  const outOfStock = stock <= 0

  return (
    <Button
      size="lg"
      className="w-full"
      onClick={handleBuy}
      disabled={createOrderMut.isPending || outOfStock}
    >
      <ShoppingCart className="mr-2" />
      {createOrderMut.isPending ? '购买中...' : outOfStock ? '暂时缺货' : '立即购买'}
    </Button>
  )
}
