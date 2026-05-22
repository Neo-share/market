export const ROUTES = {
  home: '/',
  login: '/login',
  register: '/register',
  /** 商品列表（登录后默认落地页） */
  products: '/products',
  /** 我的订单 */
  orders: '/orders',
  /** 个人中心（账户信息） */
  account: '/account',
  /** 消息中心（占位，后续可接站内信/通知） */
  messages: '/messages',
  /** 系统管理入口（侧栏工作台） */
  admin: '/admin',
  /** 用户管理（需 RBAC 权限 menu:admin_users） */
  adminUsers: '/admin/users',
  /** 超级管理员：角色/权限/菜单只读控制台 */
  adminRbac: '/admin/rbac',
  /** 超级管理员：新建与维护角色 */
  adminRbacRoles: '/admin/rbac/roles',
  /** 超级管理员：菜单树维护 */
  adminRbacMenus: '/admin/rbac/menus',
  /** 组织架构：部门管理 */
  adminSystemDepts: '/admin/system/depts',
  /** 组织架构：岗位管理 */
  adminSystemPosts: '/admin/system/posts',
  /** 系统配置：字典管理 */
  adminSystemDicts: '/admin/system/dicts',
  /** 系统配置：参数管理 */
  adminSystemConfigs: '/admin/system/configs',
  /** 系统配置：公告通知 */
  adminSystemNotices: '/admin/system/notices',
} as const

export const COOKIE_NAME = 'authjs.session-token'
export const COOKIE_NAME_SECURE = '__Secure-authjs.session-token'

export const TRPC_PATH = '/trpc'
export const HEALTH_PATH = '/healthz'
