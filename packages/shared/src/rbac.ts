/**
 * RBAC 权限码与内置超级管理员约定（与 seed、Auth 登录别名一致）。
 */

/** 内置超级管理员登录邮箱（登录框可输入 `admin` 自动映射到此邮箱） */
export const SUPER_ADMIN_EMAIL = 'admin@local.dev'

/** 内置超级管理员默认密码（首次 seed 后请尽快修改） */
export const SUPER_ADMIN_DEFAULT_PASSWORD = 'admin123'

/** 登录标识：输入 `admin`（不区分大小写）时映射为超级管理员邮箱 */
export function normalizeLoginEmail(raw: string): string {
  const t = raw.trim()
  if (t.toLowerCase() === 'admin') return SUPER_ADMIN_EMAIL
  return t
}

export const RBAC_ROLE_CODES = {
  SUPER_ADMIN: 'super_admin',
  USER: 'user',
} as const

/** 权限点编码（与数据库 permissions.code、menus.permissionCode 对齐） */
export const RBAC_PERMISSION_CODES = {
  MENU_ADMIN_USERS: 'menu:admin_users',
  /** 系统管理：角色/权限/菜单维护入口（仅建议授予超级管理员） */
  MENU_ADMIN_RBAC: 'menu:admin_rbac',
  /** 系统管理：组织架构-部门 */
  MENU_ADMIN_DEPT: 'menu:admin_dept',
  /** 系统管理：组织架构-岗位 */
  MENU_ADMIN_POST: 'menu:admin_post',
  /** 系统管理：系统配置-字典 */
  MENU_ADMIN_DICT: 'menu:admin_dict',
  /** 系统管理：系统配置-参数 */
  MENU_ADMIN_CONFIG: 'menu:admin_config',
  /** 系统管理：系统配置-公告通知 */
  MENU_ADMIN_NOTICE: 'menu:admin_notice',
  USER_LIST: 'user:list',
  /** 管理员创建用户并设初始密码 */
  USER_CREATE: 'user:create',
  /** 管理员修改用户角色集合 */
  USER_ASSIGN_ROLES: 'user:assign_roles',
  /** 启用/禁用用户（不可作用于内置超级管理员账号） */
  USER_SET_ENABLED: 'user:set_enabled',
  /** 管理员重置用户密码 */
  USER_RESET_PASSWORD: 'user:reset_password',
  RBAC_ROLE_READ: 'rbac:role:read',
  RBAC_PERMISSION_READ: 'rbac:permission:read',
  RBAC_MENU_READ: 'rbac:menu:read',
  DEPT_LIST: 'dept:list',
  DEPT_CREATE: 'dept:create',
  DEPT_UPDATE: 'dept:update',
  DEPT_DELETE: 'dept:delete',
  POST_LIST: 'post:list',
  POST_CREATE: 'post:create',
  POST_UPDATE: 'post:update',
  POST_DELETE: 'post:delete',
  DICT_TYPE_LIST: 'dict_type:list',
  DICT_TYPE_CREATE: 'dict_type:create',
  DICT_TYPE_UPDATE: 'dict_type:update',
  DICT_TYPE_DELETE: 'dict_type:delete',
  DICT_DATA_LIST: 'dict_data:list',
  DICT_DATA_CREATE: 'dict_data:create',
  DICT_DATA_UPDATE: 'dict_data:update',
  DICT_DATA_DELETE: 'dict_data:delete',
  CONFIG_LIST: 'config:list',
  CONFIG_CREATE: 'config:create',
  CONFIG_UPDATE: 'config:update',
  CONFIG_DELETE: 'config:delete',
  NOTICE_LIST: 'notice:list',
  NOTICE_CREATE: 'notice:create',
  NOTICE_UPDATE: 'notice:update',
  NOTICE_DELETE: 'notice:delete',
  MENU_ADMIN_PRODUCT: 'menu:admin_product',
  MENU_ADMIN_ORDER: 'menu:admin_order',
  PRODUCT_CREATE: 'product:create',
  PRODUCT_UPDATE: 'product:update',
  PRODUCT_DELETE: 'product:delete',
  PRODUCT_LIST_ALL: 'product:list_all',
  ORDER_LIST_ALL: 'order:list_all',
} as const

export type RbacPermissionCode = (typeof RBAC_PERMISSION_CODES)[keyof typeof RBAC_PERMISSION_CODES]

/** 受保护区系统管理入口所需的菜单权限集合 */
export const ADMIN_ENTRY_MENU_PERMISSION_CODES: readonly string[] = [
  RBAC_PERMISSION_CODES.MENU_ADMIN_USERS,
  RBAC_PERMISSION_CODES.MENU_ADMIN_RBAC,
  RBAC_PERMISSION_CODES.MENU_ADMIN_DEPT,
  RBAC_PERMISSION_CODES.MENU_ADMIN_POST,
  RBAC_PERMISSION_CODES.MENU_ADMIN_DICT,
  RBAC_PERMISSION_CODES.MENU_ADMIN_CONFIG,
  RBAC_PERMISSION_CODES.MENU_ADMIN_NOTICE,
  RBAC_PERMISSION_CODES.MENU_ADMIN_PRODUCT,
  RBAC_PERMISSION_CODES.MENU_ADMIN_ORDER,
]

/** 已解析的权限列表：含 `*` 表示超级管理员（全部权限） */
export function hasRbacPermission(holding: string[] | undefined, required: string): boolean {
  if (!holding?.length) return false
  if (holding.includes('*')) return true
  return holding.includes(required)
}

/** 是否包含超级管理员角色（任一即可） */
export function hasSuperAdminRole(roleCodes: string[] | undefined): boolean {
  if (!roleCodes?.length) return false
  return roleCodes.includes(RBAC_ROLE_CODES.SUPER_ADMIN)
}

/**
 * 与 `seed.ts` 中导航菜单编码一致：禁止删除；编码与部分字段变更受保护，避免锁死登录与管理入口。
 */
export const RBAC_PROTECTED_MENU_CODES = [
  'nav_rbac',
  'nav_rbac_roles',
  'nav_rbac_menus',
  'nav_admin_users',
  'nav_system_org',
  'nav_system_depts',
  'nav_system_posts',
  'nav_system_config',
  'nav_system_dicts',
  'nav_system_configs',
  'nav_system_notices',
  'nav_admin_products',
  'nav_admin_orders',
] as const

export type RbacProtectedMenuCode = (typeof RBAC_PROTECTED_MENU_CODES)[number]

export function isRbacProtectedMenuCode(code: string): code is RbacProtectedMenuCode {
  return (RBAC_PROTECTED_MENU_CODES as readonly string[]).includes(code)
}
