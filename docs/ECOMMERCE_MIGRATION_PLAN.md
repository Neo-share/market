# 电商化改造实施方案

> 本文是实施总纲；结构化 Spec、验收标准与任务拆分见 [spec/ECOMMERCE_MIGRATION_SPEC.md](./spec/ECOMMERCE_MIGRATION_SPEC.md)。  
> 技术架构不变（monorepo + tRPC + Prisma + Auth.js）；**仅剔除 ASR**，业务域切换为电商，**采用全新 PostgreSQL 库**。

---

## 1. 背景与目标

### 1.1 背景

仓库由「英语口语 / ASR 转写」演进为「电商 + 系统管理」混合态：

- **已具备**：`Product` / `Order` 模型、tRPC 模块、C 端商品/订单页、Admin 商品/订单管理、RBAC 与系统配置。
- **仍遗留**：含 `speech_tasks` 的历史迁移链、`apps/web` 下 `try` / `speak` / `transcribe` 与录音组件、`packages/shared` 中 speech 相关文件、Compose/文档中的 MinIO/Whisper 描述。

### 1.2 目标

| 项 | 说明 |
|----|------|
| 产品域 | 标准电商 MVP：商品浏览、登录下单、库存扣减、订单号、管理端维护 |
| 数据库 | **绿库**：不迁移旧口语数据；单一 baseline migration |
| 技术栈 | 与 [ARCHITECTURE.md](../ARCHITECTURE.md) 一致，不引入 REST 业务 API |
| 剔除 | ASR、BullMQ 转写、MinIO 录音、Whisper、`packages/asr` |

### 1.3 非目标（二期）

购物车、多 SKU、支付渠道、优惠券、售后、站内信实装、`worker` 队列消费。

---

## 2. 技术架构（保持不变）

```text
apps/web、apps/admin  →  tRPC (rewrites)  →  apps/api  →  PostgreSQL
packages/shared       —  Zod 契约单一事实源
packages/db           —  Prisma 单例
packages/trpc         —  AppRouter 类型（type-only）
apps/worker           —  idle 占位（二期支付/异步再启用）
```

约束见 `AGENTS.md`、`agents/engineering-rules.md`：禁止裸调 `/trpc`、禁止 `new PrismaClient()`、改字段顺序为 shared → db → api → web/admin。

---

## 3. 新数据库策略

### 3.1 原则

- **不**在旧库上继续叠加迁移修复 `speech_*` 表。
- 用当前定稿的 `packages/db/prisma/schema.prisma` 生成 **一条** baseline：`ecommerce_baseline`。
- 历史迁移目录移至 `docs/legacy-migrations/`（只读归档）或删除，CI/本地均对空库 `migrate deploy`。

### 3.2 执行步骤

1. 定稿 schema（含 `Product.stock`、`Order.orderNo`，见 Spec）。
2. 归档 `packages/db/prisma/migrations/*`（保留 `migration_lock.toml`）。
3. `pnpm db:migrate --name ecommerce_baseline`（空库）。
4. `pnpm db:generate` → `pnpm db:seed`。
5. 各应用 `DATABASE_URL` 指向新库；`.env.example` 移除 MinIO/Redis/Whisper。

### 3.3 环境

开发态最小拓扑：`postgres` + `api` + `web` + `admin`（端口见各 app env）。

---

## 4. 数据模型（MVP 增量）

在现有 `Product` / `Order` 上扩展：

| 模型 | 字段 | 说明 |
|------|------|------|
| `Product` | `stock Int @default(0)` | 可售库存；上架商品 `stock >= 0` |
| `Order` | `orderNo String @unique` | 对外展示单号，格式见 Spec（如 `ORD` + 日期 + 随机段） |
| `Order` | 索引 | `@@index([status, createdAt])` 便于 Admin 列表 |

**下单事务（必须）**：

1. 校验商品 `ACTIVE` 且 `stock >= quantity`。
2. 事务内：`stock` 递减、`Order` 创建（含 `orderNo`、`totalAmount`）。
3. 库存不足 → `TRPCError` `BAD_REQUEST`「库存不足」。

Auth.js 表与 RBAC / 系统模块 **保留**，仅调整 seed 文案与菜单（去除 speak/try）。

---

## 5. 分阶段实施

### 阶段 0：决策（已完成）

- MVP 含 **库存扣减** 与 **订单号**。
- 不迁移旧口语数据。
- 产出：[ECOMMERCE_MIGRATION_SPEC.md](./spec/ECOMMERCE_MIGRATION_SPEC.md)。

### 阶段 1：契约 + 新库（主仓 `packages/**`）

| 任务 | 路径 |
|------|------|
| 扩展 Zod：`stock`、`orderNo` | `packages/shared/src/schemas/product.ts`、`order.ts` |
| 删除 speech 遗留 | `packages/shared` 内 `speech*`、`transcript-*` 及测试 |
| Prisma baseline + seed | `packages/db/prisma/schema.prisma`、`migrations/`、`seed.ts` |
| 归档旧迁移 | `docs/legacy-migrations/` |

验证：`pnpm agent:scope:shared`

### 阶段 2：后端（`apps/api`）

| 任务 | 说明 |
|------|------|
| `createOrder` | Prisma `$transaction`：扣库存 + 写订单 + 生成 `orderNo` |
| `product` CRUD | 创建/更新含 `stock`；列表可选低库存筛选（可选） |
| 清理 | 移除 speech 相关 router/service（若存在） |
| 单测 | 库存不足、下架商品、并发扣库存（基础用例） |

验证：`pnpm agent:scope:api`

### 阶段 3：前端（`apps/web`、`apps/admin`）

| 任务 | web | admin |
|------|-----|-------|
| 删除 ASR 页面/组件 | `app/try/**`、`speak`、`transcribe`、`audio-upload-recognizer` 等 | — |
| 展示库存/订单号 | 商品详情、订单列表/详情 | 商品表单、订单列表 |
| 路由 | `middleware` 将 `/try`、`/speak`、`/transcribe` 重定向 `/products`（过渡 1 版） | 菜单与 seed 一致 |

验证：`pnpm agent:scope:web`、`pnpm agent:scope:admin`（或合并 scope）

### 阶段 4：工程收尾

- `infra/docker`：仅保留 postgres 与应用服务。
- 更新 `ARCHITECTURE.md`、根 README、`agents/tasks/*.yaml` 示例。
- Playwright：登录 → 浏览商品 → 下单 → 订单列表可见 `orderNo`。
- 全仓：`pnpm agent:s4:mechanical-loop`。

---

## 6. 多 Agent / Worktree 分工

| 窗口 | 建议分支 | 职责 |
|------|----------|------|
| 主仓 | `feature/ecommerce-baseline` | shared、db baseline、seed、文档 |
| `ser-*-api` | 同上或 `feature/ecommerce-api` | order/product 事务与 API 测试 |
| `ser-*-web` | `feature/ecommerce-web` | 删 ASR UI、商品/订单展示 |

**依赖**：阶段 1 契约合并后再开 api/web worktree。

---

## 7. ASR 清理清单

> **2025-05 更新**：源码侧 ASR 模块/页面已移除；**数据库迁移不在本清单范围**（新库单独初始化）。

- [x] `packages/shared`：speech / transcript 相关
- [x] `apps/web`：`try/`、`speak/`、`transcribe/`、录音上传组件；middleware 旧路由重定向
- [x] `apps/api`：speech 模块
- [x] `apps/worker`、Compose：BullMQ/Whisper/MinIO 已从 compose 移除
- [x] `docs/*`：转写流程示例已改为商品/订单
- [ ] `packages/db`：旧 migrations（**新库场景不处理**，由 DBA/运维单独 baseline）

---

## 8. 风险与对策

| 风险 | 对策 |
|------|------|
| 旧迁移与 schema 不一致 | 绿库 + 单 baseline；CI 空库 migrate |
| 超卖 | 下单使用事务 + `updateMany` 条件 `stock >= quantity` |
| 深链接 404 | middleware 重定向 |
| worktree 改 schema 冲突 | db 变更仅主仓 |

---

## 9. 工作量粗估

| 阶段 | 人天（1 全栈） |
|------|----------------|
| 1 契约+新库 | 1～1.5 |
| 2 API | 1.5～2 |
| 3 Web+Admin+清 ASR | 2～3 |
| 4 文档/CI/E2E | 0.5～1 |
| **合计** | **约 5～8 人天** |

---

## 10. 相关文档

- [ECOMMERCE_MIGRATION_SPEC.md](./spec/ECOMMERCE_MIGRATION_SPEC.md) — S0/S1/S2 与验收标准
- [ARCHITECTURE.md](../ARCHITECTURE.md) — 系统架构
- [agents/workflow.md](../agents/workflow.md) — Agent 状态机
