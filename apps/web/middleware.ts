import { ROUTES } from '@repo/shared'
import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

/** 已移除的 ASR 页面路径，旧书签重定向到商品列表 */
const LEGACY_ASR_PATH_PREFIXES = ['/try', '/speak', '/transcribe'] as const

function isLegacyAsrPath(pathname: string): boolean {
  return LEGACY_ASR_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
}

/**
 * 供 Server Layout 读取当前路径，生成登录 `callbackUrl`。
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (isLegacyAsrPath(pathname)) {
    return NextResponse.redirect(new URL(ROUTES.products, request.url))
  }

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-pathname', pathname)
  return NextResponse.next({ request: { headers: requestHeaders } })
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
