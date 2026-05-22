// 这个文件是 NextAuth 的 API 路由，用于处理身份验证相关的 HTTP 请求。
// 它导出 GET 和 POST 方法，分别用于处理 GET 和 POST 请求。

import { handlers } from '@/auth'

export const { GET, POST } = handlers
