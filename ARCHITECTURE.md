# 项目整体架构说明

本文描述 monorepo 的整体技术架构、分层职责、关键数据流与扩展约束，作为项目级入口文档。

---

## 1. 系统目标

本系统是一个 **全栈学习/商品平台**，当前核心能力包括：

- **用户与鉴权**：邮箱密码注册登录（Auth.js v5 + JWT）。
- **商品与订单**：登录用户浏览商品、下单、查看订单（C 端 `apps/web`）。
- **系统管理**：RBAC、组织架构、字典/参数/公告、商品与订单管理（`apps/admin` + 对应 tRPC 模块）。
- **工程化**：Agent 任务编排、范围校验、质量门禁（`pnpm agent:gate` / `gate:pr` 等）。

> 历史版本曾包含英语口语 ASR 转写链路，该能力已移除；`apps/worker` 保留为占位进程，便于后续扩展异步任务。

---

## 2. 技术栈总览

| 维度 | 选型 |
|---|---|
| Monorepo | pnpm workspaces + Turborepo |
| 语言 | TypeScript 5.7（strict） |
| 前端 | Next.js 15 App Router + React 19 + Tailwind + shadcn/ui |
| 管理端 | Next.js 15（`apps/admin`） |
| 后端 API | Fastify 5 + tRPC v11 |
| 数据库 | PostgreSQL 16 + Prisma 6 |
| 鉴权 | Auth.js v5（JWT）+ Fastify 侧 cookie 校验 |
| 测试 | Vitest + Playwright |
| 规范 | Biome（lint + format） |
| Agent 自动化 | `agents/*.tasks.yaml` + `ops/agent-scope-check.mjs` + `pnpm agent:gate` |

---

## 3. Monorepo 分层结构

```text
apps/
  web/      用户端 Next.js（商品、订单、账户）
  admin/    管理端 Next.js（RBAC、系统配置、商品/订单管理）
  api/      Fastify + tRPC 服务
  worker/   后台占位进程（当前无队列消费）
packages/
  shared/   跨端 schema/类型/常量（单一事实源）
  db/       Prisma schema + 单例 client
  trpc/     AppRouter 类型导出（type-only）
  config/   共享 TS 配置
agents/     Agent 执行规范与机读任务
ops/        运维与自动化脚本
infra/      Docker / nginx
```

---

## 4. 分层职责

### 4.1 `apps/web`

- 用户端页面：首页、登录/注册、商品列表与详情、订单、个人中心、消息占位。
- 通过 `lib/trpc` 调用后端；受保护路由在 Server Layout 中 `auth()` 校验。

### 4.2 `apps/admin`

- 管理端工作台：用户、RBAC、组织架构、系统配置、商品与订单管理。
- 与 web 共用 API（tRPC）与 Auth 体系，独立 Next 应用与路由。

### 4.3 `apps/api`

- 业务入口统一由 tRPC 暴露（`user`、`product`、`order`、`rbac`、`system` 等）。
- Procedure 只做编排，业务逻辑在 `modules/<domain>/*.service.ts`。
- 基础设施路由：`GET /healthz`。

### 4.4 `apps/worker`

- 当前为 **idle 占位进程**（无 BullMQ 消费、无 ASR）。
- 后续新增异步任务时可在此扩展，模式参考历史 worker 文档或 Agent 技能说明。

### 4.5 `packages/shared`

- 所有跨端 Zod Schema、路由常量（`ROUTES`）、RBAC 权限码的唯一定义位置。

### 4.6 `packages/db`

- Prisma schema 与统一 `prisma` 单例；模型含 User、Product、Order、RBAC、系统配置等。

---

## 5. 关键数据流

### 5.1 登录与受保护页面

1. 用户在 `apps/web` 登录（Credentials → Auth.js JWT cookie）。
2. 访问 `/products` 等受保护路由时，Layout 校验 session，未登录 redirect 到 `/login?callbackUrl=...`。
3. 客户端 tRPC 请求经 Next rewrites 转发到 Fastify，`plugins/auth` 解析同一 cookie。

### 5.2 商品与订单

1. 前端 `trpc.product.*` 拉取商品列表/详情。
2. 下单 `trpc.order.create`（需登录），写入 `orders` 表并关联 `products`。
3. 用户端 `/orders` 查看自己的订单；管理端 `order.*` 可查看全部（需权限）。

### 5.3 管理端 RBAC

1. 超级管理员通过 seed 内置账号登录 admin。
2. 菜单与按钮权限由 `permissions` / `menus` 与 JWT 内角色并集控制。
3. 系统配置类数据走 `system.*` tRPC 模块。

---

## 6. 架构约束（必须遵守）

- Schema 单一事实源：`packages/shared/schemas`。
- 业务 API **tRPC-only**；禁止新增 REST 业务路由。
- 前端禁止裸 `fetch('/trpc/...')` 做业务调用。
- Prisma 统一 `@repo/db` 单例。
- 环境变量各应用经 `config/env.ts`（Zod）导出。
- 错误：后端 `TRPCError` + pino 日志。

---

## 7. 运行拓扑（开发态）

典型本地组合：

- `postgres` — 数据库
- `api` — `:3001`
- `web` — `:3000`
- `admin` — 独立端口（见 `.env` / `ADMIN_PORT`）

链路：`web/admin → (rewrites) → api → postgres`。

开发态最小依赖为 **PostgreSQL** 与各 Node 应用；历史 ASR 相关的 Redis、MinIO、Whisper 等 **已移除**，不再为当前业务所需。

---

## 8. 扩展建议

- 新字段/接口：先改 `packages/shared` schema → Prisma（如需）→ `modules/<domain>` → 前端 tRPC 调用。
- 新异步任务：在 `apps/worker` 恢复队列消费模式，API 侧仅入队快速返回。
- 新页面：web 与 admin 分应用维护，共用 shared 契约。

---

## 9. Agent 自动执行架构（摘要）

- **任务定义**：`agents/agent-orchestration.tasks.yaml` + `agents/tasks/*.tasks.yaml`
- **范围策略**：`pnpm agent:scope:auto` → `pnpm agent:scope:<scope>`
- **质量门禁**：`pnpm agent:gate`（typecheck + lint + test:run）

详见 `agents/workflow.md` 与 `docs/AGENT_AUTOMATION_LAYER_GUIDE.md`。

---

若与模块级文档（如 `apps/web/ARCHITECTURE.md`）冲突，以代码与 `AGENTS.md` 为准，并同步修正文档。
