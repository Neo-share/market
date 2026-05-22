/**
 * 初始化 RBAC：角色、权限、菜单、内置超级管理员（admin / admin123 映射邮箱见 @repo/shared rbac）。
 * 运行：pnpm db:seed（需在 packages/db 配置 prisma.seed）
 */
import { PrismaClient } from '@prisma/client'
import {
  RBAC_PERMISSION_CODES,
  RBAC_ROLE_CODES,
  type RbacMenuStatus,
  type RbacMenuType,
  SUPER_ADMIN_DEFAULT_PASSWORD,
  SUPER_ADMIN_EMAIL,
} from '@repo/shared'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

const PERMISSION_SEED: { code: string; name: string }[] = [
  { code: RBAC_PERMISSION_CODES.MENU_ADMIN_USERS, name: '菜单-用户管理' },
  { code: RBAC_PERMISSION_CODES.MENU_ADMIN_RBAC, name: '菜单-系统管理(RBAC)' },
  { code: RBAC_PERMISSION_CODES.USER_LIST, name: '数据-用户列表' },
  { code: RBAC_PERMISSION_CODES.USER_CREATE, name: '数据-创建用户' },
  { code: RBAC_PERMISSION_CODES.USER_ASSIGN_ROLES, name: '数据-分配用户角色' },
  { code: RBAC_PERMISSION_CODES.USER_SET_ENABLED, name: '数据-启停用户' },
  { code: RBAC_PERMISSION_CODES.USER_RESET_PASSWORD, name: '数据-重置用户密码' },
  { code: RBAC_PERMISSION_CODES.RBAC_ROLE_READ, name: '数据-角色列表' },
  { code: RBAC_PERMISSION_CODES.RBAC_PERMISSION_READ, name: '数据-权限列表' },
  { code: RBAC_PERMISSION_CODES.RBAC_MENU_READ, name: '数据-菜单列表' },
  { code: RBAC_PERMISSION_CODES.MENU_ADMIN_DEPT, name: '菜单-部门管理' },
  { code: RBAC_PERMISSION_CODES.MENU_ADMIN_POST, name: '菜单-岗位管理' },
  { code: RBAC_PERMISSION_CODES.MENU_ADMIN_DICT, name: '菜单-字典管理' },
  { code: RBAC_PERMISSION_CODES.MENU_ADMIN_CONFIG, name: '菜单-参数管理' },
  { code: RBAC_PERMISSION_CODES.MENU_ADMIN_NOTICE, name: '菜单-公告通知' },
  { code: RBAC_PERMISSION_CODES.DEPT_LIST, name: '数据-部门列表' },
  { code: RBAC_PERMISSION_CODES.DEPT_CREATE, name: '数据-创建部门' },
  { code: RBAC_PERMISSION_CODES.DEPT_UPDATE, name: '数据-更新部门' },
  { code: RBAC_PERMISSION_CODES.DEPT_DELETE, name: '数据-删除部门' },
  { code: RBAC_PERMISSION_CODES.POST_LIST, name: '数据-岗位列表' },
  { code: RBAC_PERMISSION_CODES.POST_CREATE, name: '数据-创建岗位' },
  { code: RBAC_PERMISSION_CODES.POST_UPDATE, name: '数据-更新岗位' },
  { code: RBAC_PERMISSION_CODES.POST_DELETE, name: '数据-删除岗位' },
  { code: RBAC_PERMISSION_CODES.DICT_TYPE_LIST, name: '数据-字典类型列表' },
  { code: RBAC_PERMISSION_CODES.DICT_TYPE_CREATE, name: '数据-创建字典类型' },
  { code: RBAC_PERMISSION_CODES.DICT_TYPE_UPDATE, name: '数据-更新字典类型' },
  { code: RBAC_PERMISSION_CODES.DICT_TYPE_DELETE, name: '数据-删除字典类型' },
  { code: RBAC_PERMISSION_CODES.DICT_DATA_LIST, name: '数据-字典数据列表' },
  { code: RBAC_PERMISSION_CODES.DICT_DATA_CREATE, name: '数据-创建字典数据' },
  { code: RBAC_PERMISSION_CODES.DICT_DATA_UPDATE, name: '数据-更新字典数据' },
  { code: RBAC_PERMISSION_CODES.DICT_DATA_DELETE, name: '数据-删除字典数据' },
  { code: RBAC_PERMISSION_CODES.CONFIG_LIST, name: '数据-参数列表' },
  { code: RBAC_PERMISSION_CODES.CONFIG_CREATE, name: '数据-创建参数' },
  { code: RBAC_PERMISSION_CODES.CONFIG_UPDATE, name: '数据-更新参数' },
  { code: RBAC_PERMISSION_CODES.CONFIG_DELETE, name: '数据-删除参数' },
  { code: RBAC_PERMISSION_CODES.NOTICE_LIST, name: '数据-公告通知列表' },
  { code: RBAC_PERMISSION_CODES.NOTICE_CREATE, name: '数据-创建公告通知' },
  { code: RBAC_PERMISSION_CODES.NOTICE_UPDATE, name: '数据-更新公告通知' },
  { code: RBAC_PERMISSION_CODES.NOTICE_DELETE, name: '数据-删除公告通知' },
  { code: RBAC_PERMISSION_CODES.MENU_ADMIN_PRODUCT, name: '菜单-商品管理' },
  { code: RBAC_PERMISSION_CODES.MENU_ADMIN_ORDER, name: '菜单-订单管理' },
  { code: RBAC_PERMISSION_CODES.PRODUCT_CREATE, name: '数据-创建商品' },
  { code: RBAC_PERMISSION_CODES.PRODUCT_UPDATE, name: '数据-更新商品' },
  { code: RBAC_PERMISSION_CODES.PRODUCT_DELETE, name: '数据-删除商品' },
  { code: RBAC_PERMISSION_CODES.PRODUCT_LIST_ALL, name: '数据-商品列表(全部)' },
  { code: RBAC_PERMISSION_CODES.ORDER_LIST_ALL, name: '数据-订单列表(全部)' },
]

const MENU_SEED: {
  code: string
  name: string
  menuType: RbacMenuType
  path: string | null
  component: string | null
  query: string | null
  icon: string | null
  isFrame: boolean
  isCache: boolean
  visible: boolean
  status: RbacMenuStatus
  alwaysShow: boolean
  parentCode: string | null
  sortOrder: number
  permissionCode: string | null
}[] = [
  {
    code: 'nav_rbac',
    name: '权限与菜单',
    menuType: 'DIRECTORY',
    path: '/admin/rbac',
    component: null,
    query: null,
    icon: 'shield',
    isFrame: false,
    isCache: false,
    visible: true,
    status: 'ACTIVE',
    alwaysShow: true,
    parentCode: null,
    sortOrder: 24,
    permissionCode: RBAC_PERMISSION_CODES.MENU_ADMIN_RBAC,
  },
  {
    code: 'nav_rbac_roles',
    name: '角色管理',
    menuType: 'MENU',
    path: '/admin/rbac/roles',
    component: 'admin/rbac/roles/index',
    query: null,
    icon: 'users-round',
    isFrame: false,
    isCache: false,
    visible: true,
    status: 'ACTIVE',
    alwaysShow: false,
    parentCode: 'nav_rbac',
    sortOrder: 25,
    permissionCode: RBAC_PERMISSION_CODES.MENU_ADMIN_RBAC,
  },
  {
    code: 'nav_rbac_menus',
    name: '菜单维护',
    menuType: 'MENU',
    path: '/admin/rbac/menus',
    component: 'admin/rbac/menus/index',
    query: null,
    icon: 'list-tree',
    isFrame: false,
    isCache: false,
    visible: true,
    status: 'ACTIVE',
    alwaysShow: false,
    parentCode: 'nav_rbac',
    sortOrder: 26,
    permissionCode: RBAC_PERMISSION_CODES.MENU_ADMIN_RBAC,
  },
  {
    code: 'nav_admin_users',
    name: '用户管理',
    menuType: 'MENU',
    path: '/admin/users',
    component: 'admin/users/index',
    query: null,
    icon: 'users',
    isFrame: false,
    isCache: false,
    visible: true,
    status: 'ACTIVE',
    alwaysShow: false,
    parentCode: null,
    sortOrder: 30,
    permissionCode: RBAC_PERMISSION_CODES.MENU_ADMIN_USERS,
  },
  {
    code: 'nav_system_org',
    name: '组织架构',
    menuType: 'DIRECTORY',
    path: null,
    component: null,
    query: null,
    icon: 'building-2',
    isFrame: false,
    isCache: false,
    visible: true,
    status: 'ACTIVE',
    alwaysShow: true,
    parentCode: null,
    sortOrder: 31,
    permissionCode: null,
  },
  {
    code: 'nav_system_depts',
    name: '部门管理',
    menuType: 'MENU',
    path: '/admin/system/depts',
    component: 'admin/system/depts/index',
    query: null,
    icon: 'sitemap',
    isFrame: false,
    isCache: false,
    visible: true,
    status: 'ACTIVE',
    alwaysShow: false,
    parentCode: 'nav_system_org',
    sortOrder: 32,
    permissionCode: RBAC_PERMISSION_CODES.MENU_ADMIN_DEPT,
  },
  {
    code: 'nav_system_posts',
    name: '岗位管理',
    menuType: 'MENU',
    path: '/admin/system/posts',
    component: 'admin/system/posts/index',
    query: null,
    icon: 'briefcase-business',
    isFrame: false,
    isCache: false,
    visible: true,
    status: 'ACTIVE',
    alwaysShow: false,
    parentCode: 'nav_system_org',
    sortOrder: 33,
    permissionCode: RBAC_PERMISSION_CODES.MENU_ADMIN_POST,
  },
  {
    code: 'nav_system_config',
    name: '系统配置',
    menuType: 'DIRECTORY',
    path: null,
    component: null,
    query: null,
    icon: 'settings',
    isFrame: false,
    isCache: false,
    visible: true,
    status: 'ACTIVE',
    alwaysShow: true,
    parentCode: null,
    sortOrder: 34,
    permissionCode: null,
  },
  {
    code: 'nav_system_dicts',
    name: '字典管理',
    menuType: 'MENU',
    path: '/admin/system/dicts',
    component: 'admin/system/dicts/index',
    query: null,
    icon: 'book-open-text',
    isFrame: false,
    isCache: false,
    visible: true,
    status: 'ACTIVE',
    alwaysShow: false,
    parentCode: 'nav_system_config',
    sortOrder: 35,
    permissionCode: RBAC_PERMISSION_CODES.MENU_ADMIN_DICT,
  },
  {
    code: 'nav_system_configs',
    name: '参数管理',
    menuType: 'MENU',
    path: '/admin/system/configs',
    component: 'admin/system/configs/index',
    query: null,
    icon: 'sliders-horizontal',
    isFrame: false,
    isCache: false,
    visible: true,
    status: 'ACTIVE',
    alwaysShow: false,
    parentCode: 'nav_system_config',
    sortOrder: 36,
    permissionCode: RBAC_PERMISSION_CODES.MENU_ADMIN_CONFIG,
  },
  {
    code: 'nav_system_notices',
    name: '公告通知',
    menuType: 'MENU',
    path: '/admin/system/notices',
    component: 'admin/system/notices/index',
    query: null,
    icon: 'megaphone',
    isFrame: false,
    isCache: false,
    visible: true,
    status: 'ACTIVE',
    alwaysShow: false,
    parentCode: 'nav_system_config',
    sortOrder: 37,
    permissionCode: RBAC_PERMISSION_CODES.MENU_ADMIN_NOTICE,
  },
  {
    code: 'nav_admin_products',
    name: '商品管理',
    menuType: 'MENU',
    path: '/admin/products',
    component: 'admin/products/index',
    query: null,
    icon: 'shopping-bag',
    isFrame: false,
    isCache: false,
    visible: true,
    status: 'ACTIVE',
    alwaysShow: false,
    parentCode: null,
    sortOrder: 40,
    permissionCode: RBAC_PERMISSION_CODES.MENU_ADMIN_PRODUCT,
  },
  {
    code: 'nav_admin_orders',
    name: '订单管理',
    menuType: 'MENU',
    path: '/admin/orders',
    component: 'admin/orders/index',
    query: null,
    icon: 'receipt',
    isFrame: false,
    isCache: false,
    visible: true,
    status: 'ACTIVE',
    alwaysShow: false,
    parentCode: null,
    sortOrder: 41,
    permissionCode: RBAC_PERMISSION_CODES.MENU_ADMIN_ORDER,
  },
]

const DEPT_SEED: {
  code: string
  name: string
  parentCode: string | null
  sortOrder: number
  leader: string | null
  mobile: string | null
  email: string | null
}[] = [
  {
    code: 'head_office',
    name: '总部',
    parentCode: null,
    sortOrder: 0,
    leader: '系统管理员',
    mobile: '13800000000',
    email: 'admin@local.dev',
  },
  {
    code: 'engineering_center',
    name: '研发中心',
    parentCode: 'head_office',
    sortOrder: 10,
    leader: '研发负责人',
    mobile: '13800000001',
    email: 'rd@local.dev',
  },
]

const POST_SEED: { code: string; name: string; sortOrder: number; remark: string | null }[] = [
  { code: 'developer', name: '开发工程师', sortOrder: 10, remark: '默认研发岗位' },
  { code: 'product_manager', name: '产品经理', sortOrder: 20, remark: '默认产品岗位' },
]

const DICT_TYPE_SEED: { code: string; name: string; remark: string | null }[] = [
  { code: 'gender', name: '性别', remark: '用户资料常用字典' },
  { code: 'notice_level', name: '公告级别', remark: '公告通知展示级别' },
]

const DICT_DATA_SEED: {
  dictTypeCode: string
  label: string
  value: string
  sortOrder: number
  remark: string | null
}[] = [
  { dictTypeCode: 'gender', label: '男', value: 'MALE', sortOrder: 10, remark: null },
  { dictTypeCode: 'gender', label: '女', value: 'FEMALE', sortOrder: 20, remark: null },
  { dictTypeCode: 'gender', label: '未知', value: 'UNKNOWN', sortOrder: 30, remark: null },
  { dictTypeCode: 'notice_level', label: '普通', value: 'NORMAL', sortOrder: 10, remark: null },
  { dictTypeCode: 'notice_level', label: '重要', value: 'IMPORTANT', sortOrder: 20, remark: null },
]

const SYS_CONFIG_SEED: { key: string; name: string; value: string; builtin: boolean }[] = [
  { key: 'site_name', name: '站点名称', value: 'Spoken English Recognition', builtin: true },
  { key: 'site_icp', name: '备案号', value: 'ICP-LOCAL-000001', builtin: false },
]

const ORDER_SEED: {
  id: string
  orderNo: string
  productId: string
  quantity: number
  totalAmount: number
  status: 'PENDING' | 'PAID' | 'COMPLETED' | 'CANCELLED'
  createdAt: Date
}[] = [
  {
    id: 'order_001',
    orderNo: 'ORD202605200001',
    productId: 'product_basic',
    quantity: 1,
    totalAmount: 19900,
    status: 'PAID',
    createdAt: new Date(Date.now() - 86400000 * 2),
  },
  {
    id: 'order_002',
    orderNo: 'ORD202605170002',
    productId: 'product_intermediate',
    quantity: 1,
    totalAmount: 39900,
    status: 'COMPLETED',
    createdAt: new Date(Date.now() - 86400000 * 5),
  },
  {
    id: 'order_003',
    orderNo: 'ORD202605210003',
    productId: 'product_practice',
    quantity: 2,
    totalAmount: 59800,
    status: 'PENDING',
    createdAt: new Date(Date.now() - 86400000),
  },
  {
    id: 'order_004',
    orderNo: 'ORD202605120004',
    productId: 'product_basic',
    quantity: 1,
    totalAmount: 19900,
    status: 'CANCELLED',
    createdAt: new Date(Date.now() - 86400000 * 10),
  },
]

const PRODUCT_SEED: {
  code: string
  name: string
  description: string
  price: number
  imageUrl: string | null
  category: string
  stock: number
  status: 'ACTIVE' | 'INACTIVE'
}[] = [
  {
    code: 'product_basic',
    name: '入门学习包',
    description: '适合初学者的基础课程包，包含核心章节与练习资料。共 20 节课，每节课 30 分钟。',
    price: 19900,
    imageUrl:
      'https://neeko-copilot.bytedance.net/api/text_to_image?prompt=learning%20course%20cover%20with%20books&image_size=landscape_16_9',
    category: '课程',
    stock: 100,
    status: 'ACTIVE',
  },
  {
    code: 'product_intermediate',
    name: '进阶提升包',
    description: '适合有一定基础的学员，包含实用场景与专项训练。共 30 节课，每节课 45 分钟。',
    price: 39900,
    imageUrl:
      'https://neeko-copilot.bytedance.net/api/text_to_image?prompt=advanced%20professional%20course&image_size=landscape_16_9',
    category: '课程',
    stock: 50,
    status: 'ACTIVE',
  },
  {
    code: 'product_premium',
    name: 'VIP 一对一辅导',
    description: '专属导师一对一辅导，定制学习计划。共 40 课时，每课时 60 分钟。',
    price: 99900,
    imageUrl:
      'https://neeko-copilot.bytedance.net/api/text_to_image?prompt=VIP%20private%20tutoring%20elegant&image_size=landscape_16_9',
    category: '课程',
    stock: 0,
    status: 'INACTIVE',
  },
  {
    code: 'product_practice',
    name: '练习加油包',
    description: '100 次在线练习机会，每次 15 分钟，随时随地巩固所学。',
    price: 29900,
    imageUrl:
      'https://neeko-copilot.bytedance.net/api/text_to_image?prompt=online%20practice%20training&image_size=landscape_16_9',
    category: '套餐',
    stock: 200,
    status: 'ACTIVE',
  },
  {
    code: 'product_assessment',
    name: '能力评估服务',
    description: '专业评估与详细报告，提供个性化改进建议。',
    price: 19900,
    imageUrl:
      'https://neeko-copilot.bytedance.net/api/text_to_image?prompt=assessment%20report%20professional&image_size=landscape_16_9',
    category: '服务',
    stock: 30,
    status: 'INACTIVE',
  },
]

async function main() {
  // 历史 ASR 菜单（口语/试用页）清理；新库无对应记录时为空操作
  await prisma.menu.deleteMany({
    where: { code: { in: ['nav_dashboard', 'nav_speak', 'nav_try'] } },
  })

  for (const p of PERMISSION_SEED) {
    await prisma.permission.upsert({
      where: { code: p.code },
      create: p,
      update: { name: p.name },
    })
  }

  const superRole = await prisma.role.upsert({
    where: { code: RBAC_ROLE_CODES.SUPER_ADMIN },
    create: {
      code: RBAC_ROLE_CODES.SUPER_ADMIN,
      name: '超级管理员',
      description: '内置角色，拥有全部菜单与权限',
      isSystem: true,
    },
    update: { name: '超级管理员', description: '内置角色，拥有全部菜单与权限', isSystem: true },
  })

  const userRole = await prisma.role.upsert({
    where: { code: RBAC_ROLE_CODES.USER },
    create: {
      code: RBAC_ROLE_CODES.USER,
      name: '普通用户',
      description: '默认注册用户',
      isSystem: true,
    },
    update: { name: '普通用户', description: '默认注册用户', isSystem: true },
  })

  const allPermissions = await prisma.permission.findMany({ select: { id: true, code: true } })

  await prisma.role.update({
    where: { id: superRole.id },
    data: {
      permissions: { set: allPermissions.map((p) => ({ id: p.id })) },
    },
  })

  const userPermCodes = new Set<string>()
  const userPermIds = allPermissions
    .filter((p) => userPermCodes.has(p.code))
    .map((p) => ({ id: p.id }))
  await prisma.role.update({
    where: { id: userRole.id },
    data: { permissions: { set: userPermIds } },
  })

  for (const m of MENU_SEED) {
    let parentId: string | null = null
    if (m.parentCode) {
      const parent = await prisma.menu.findUnique({
        where: { code: m.parentCode },
        select: { id: true },
      })
      parentId = parent?.id ?? null
    }
    await prisma.menu.upsert({
      where: { code: m.code },
      create: {
        code: m.code,
        name: m.name,
        menuType: m.menuType,
        path: m.path,
        component: m.component,
        query: m.query,
        icon: m.icon,
        isFrame: m.isFrame,
        isCache: m.isCache,
        visible: m.visible,
        status: m.status,
        alwaysShow: m.alwaysShow,
        parentId,
        sortOrder: m.sortOrder,
        permissionCode: m.permissionCode,
      },
      update: {
        name: m.name,
        menuType: m.menuType,
        path: m.path,
        component: m.component,
        query: m.query,
        icon: m.icon,
        isFrame: m.isFrame,
        isCache: m.isCache,
        visible: m.visible,
        status: m.status,
        alwaysShow: m.alwaysShow,
        parentId,
        sortOrder: m.sortOrder,
        permissionCode: m.permissionCode,
      },
    })
  }

  for (const d of DEPT_SEED) {
    let parentId: string | null = null
    if (d.parentCode) {
      const parent = await prisma.dept.findUnique({
        where: { code: d.parentCode },
        select: { id: true },
      })
      parentId = parent?.id ?? null
    }
    await prisma.dept.upsert({
      where: { code: d.code },
      create: {
        code: d.code,
        name: d.name,
        parentId,
        sortOrder: d.sortOrder,
        leader: d.leader,
        mobile: d.mobile,
        email: d.email,
        status: 'ACTIVE',
      },
      update: {
        name: d.name,
        parentId,
        sortOrder: d.sortOrder,
        leader: d.leader,
        mobile: d.mobile,
        email: d.email,
        status: 'ACTIVE',
      },
    })
  }

  for (const p of POST_SEED) {
    await prisma.post.upsert({
      where: { code: p.code },
      create: {
        code: p.code,
        name: p.name,
        sortOrder: p.sortOrder,
        status: 'ACTIVE',
        remark: p.remark,
      },
      update: {
        name: p.name,
        sortOrder: p.sortOrder,
        status: 'ACTIVE',
        remark: p.remark,
      },
    })
  }

  for (const t of DICT_TYPE_SEED) {
    await prisma.dictType.upsert({
      where: { code: t.code },
      create: {
        code: t.code,
        name: t.name,
        status: 'ACTIVE',
        remark: t.remark,
      },
      update: {
        name: t.name,
        status: 'ACTIVE',
        remark: t.remark,
      },
    })
  }

  for (const item of DICT_DATA_SEED) {
    await prisma.dictData.upsert({
      where: {
        dictTypeCode_value: {
          dictTypeCode: item.dictTypeCode,
          value: item.value,
        },
      },
      create: {
        dictTypeCode: item.dictTypeCode,
        label: item.label,
        value: item.value,
        sortOrder: item.sortOrder,
        status: 'ACTIVE',
        remark: item.remark,
      },
      update: {
        label: item.label,
        sortOrder: item.sortOrder,
        status: 'ACTIVE',
        remark: item.remark,
      },
    })
  }

  for (const cfg of SYS_CONFIG_SEED) {
    await prisma.sysConfig.upsert({
      where: { key: cfg.key },
      create: cfg,
      update: {
        name: cfg.name,
        value: cfg.value,
        builtin: cfg.builtin,
      },
    })
  }

  for (const p of PRODUCT_SEED) {
    await prisma.product.upsert({
      where: { id: p.code },
      create: {
        id: p.code,
        name: p.name,
        description: p.description,
        price: p.price,
        imageUrl: p.imageUrl,
        category: p.category,
        stock: p.stock,
        status: p.status,
      },
      update: {
        name: p.name,
        description: p.description,
        price: p.price,
        imageUrl: p.imageUrl,
        category: p.category,
        stock: p.stock,
        status: p.status,
      },
    })
  }

  const passwordHash = await bcrypt.hash(SUPER_ADMIN_DEFAULT_PASSWORD, 10)
  const superAdmin = await prisma.user.upsert({
    where: { email: SUPER_ADMIN_EMAIL },
    create: {
      email: SUPER_ADMIN_EMAIL,
      name: 'admin',
      passwordHash,
      roles: { connect: [{ id: superRole.id }] },
    },
    update: {
      name: 'admin',
      passwordHash,
      roles: { set: [{ id: superRole.id }] },
    },
  })

  for (const order of ORDER_SEED) {
    await prisma.order.upsert({
      where: { id: order.id },
      create: {
        id: order.id,
        orderNo: order.orderNo,
        userId: superAdmin.id,
        productId: order.productId,
        quantity: order.quantity,
        totalAmount: order.totalAmount,
        status: order.status,
        createdAt: order.createdAt,
      },
      update: {
        orderNo: order.orderNo,
        userId: superAdmin.id,
        productId: order.productId,
        quantity: order.quantity,
        totalAmount: order.totalAmount,
        status: order.status,
        createdAt: order.createdAt,
      },
    })
  }

  const usersWithoutRoles = await prisma.user.findMany({
    where: { roles: { none: {} } },
    select: { id: true },
  })
  for (const { id } of usersWithoutRoles) {
    await prisma.user.update({
      where: { id },
      data: { roles: { connect: { id: userRole.id } } },
    })
  }

  console.info('[seed] RBAC + super admin ready:', SUPER_ADMIN_EMAIL)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
