import { auth } from '@/auth'
import {
  ADMIN_ENTRY_MENU_PERMISSION_CODES,
  ROUTES,
  hasRbacPermission,
  hasSuperAdminRole,
} from '@repo/shared'
import { NextResponse } from 'next/server'

export default auth(async function middleware(req) {
  const session = await auth()
  const { pathname } = req.nextUrl

  if (!session?.user) {
    if (pathname === '/login') {
      return NextResponse.next()
    }
    return NextResponse.redirect(new URL('/login', req.url))
  }

  if (pathname === '/login') {
    return NextResponse.redirect(new URL(ROUTES.admin, req.url))
  }

  if (pathname.startsWith('/admin')) {
    const codes = session.user.permissionCodes ?? []
    const roles = session.user.roleCodes ?? []
    const allowed =
      hasSuperAdminRole(roles) ||
      ADMIN_ENTRY_MENU_PERMISSION_CODES.some((code) => hasRbacPermission(codes, code))
    if (!allowed) {
      return NextResponse.redirect(new URL('/', req.url))
    }
  }

  return NextResponse.next()
})

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
}
