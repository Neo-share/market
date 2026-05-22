import { randomBytes } from 'node:crypto'

/** 生成对外展示订单号：ORD + YYYYMMDD + 6 位随机十六进制 */
export function generateOrderNo(now = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  const rand = randomBytes(3).toString('hex').toUpperCase()
  return `ORD${y}${m}${d}${rand}`
}
