# 商品购买功能打通 - 实现计划

## 需求分析

用户需要打通管理端与用户端的商品购买功能，具体需求：
1. **管理端商品管理**：对商品进行上架和下架操作
2. **管理端订单查看**：查看所有用户的订单记录

## 现有代码分析

### 已存在的功能

**后端 API**：
- `product.service.ts` - 商品CRUD服务（支持列表、详情、创建、更新、删除）
- `order.service.ts` - 订单服务（支持用户订单列表、详情、创建、状态更新）
- `product.router.ts` - 商品路由（公开查询、权限保护的增删改）
- `order.router.ts` - 订单路由（用户订单管理）

**用户端**：
- `/products` - 商品列表页面
- `/products/[id]` - 商品详情页面（含购买按钮）
- `/orders` - 用户订单列表

**管理端**：
- 已有用户管理、RBAC管理、系统管理等模块

### 缺失的功能

1. 管理端查询所有商品（包含下架商品）
2. 管理端商品上架/下架功能
3. 管理端查看所有订单
4. 管理端商品管理页面
5. 管理端订单管理页面

## 实现计划

### 1. 权限配置（packages/shared/src/rbac.ts）

添加商品管理和订单管理相关权限码：
- `MENU_ADMIN_PRODUCT` - 商品管理菜单权限
- `MENU_ADMIN_ORDER` - 订单管理菜单权限
- `PRODUCT_LIST_ALL` - 查询所有商品（含下架）
- `ORDER_LIST_ALL` - 查询所有订单

### 2. 后端服务层

**product.service.ts**：
- 添加 `listProductsForAdmin` - 管理员查询所有商品（支持状态筛选）
- 添加 `updateProductStatus` - 更新商品状态（上架/下架）

**order.service.ts**：
- 添加 `listOrdersForAdmin` - 管理员查询所有订单

### 3. 后端路由层

**product.router.ts**：
- 添加 `listForAdmin` - 管理员商品列表
- 添加 `updateStatus` - 更新商品状态

**order.router.ts**：
- 添加 `listForAdmin` - 管理员订单列表

### 4. 管理端页面

**商品管理页面**（apps/admin/app/admin/products/page.tsx）：
- 商品列表（支持状态筛选）
- 上架/下架操作按钮
- 商品详情查看

**订单管理页面**（apps/admin/app/admin/orders/page.tsx）：
- 订单列表（支持状态筛选）
- 订单详情查看

### 5. 菜单配置（seed.ts）

添加商品管理和订单管理的菜单配置

## 文件修改清单

| 文件路径 | 修改类型 | 说明 |
|---------|---------|------|
| `packages/shared/src/rbac.ts` | 修改 | 添加权限码常量 |
| `apps/api/src/modules/product/product.service.ts` | 修改 | 添加管理员查询和状态更新方法 |
| `apps/api/src/modules/order/order.service.ts` | 修改 | 添加管理员订单查询方法 |
| `apps/api/src/modules/product/product.router.ts` | 修改 | 添加管理员路由 |
| `apps/api/src/modules/order/order.router.ts` | 修改 | 添加管理员路由 |
| `packages/db/prisma/seed.ts` | 修改 | 添加商品管理和订单管理菜单 |
| `apps/admin/app/admin/products/page.tsx` | 新建 | 商品管理页面 |
| `apps/admin/app/admin/orders/page.tsx` | 新建 | 订单管理页面 |

## 风险与注意事项

1. **权限控制**：管理员路由必须使用 `permissionProcedure` 保护
2. **数据安全**：管理员订单查询需确保不泄露敏感用户信息
3. **状态流转**：商品状态仅允许在 ACTIVE 和 INACTIVE 之间切换
4. **数据库迁移**：无需新的数据库迁移，现有 schema 已支持

## 执行顺序

1. 修改权限配置 → 
2. 修改后端服务层 → 
3. 修改后端路由层 → 
4. 修改 seed 数据 → 
5. 创建管理端页面