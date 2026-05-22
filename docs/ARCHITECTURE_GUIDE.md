# 架构指南（人类可读版）

> 读者：新同学、研发负责人、测试/运维、AI Agent。  
> 与 `ARCHITECTURE.md` 对齐；细节以代码与 `AGENTS.md` 为准。

---

## 1. 项目是什么

全栈 **学习/商品平台**（monorepo），当前主链路：

1. 用户注册/登录（Auth.js）。
2. 浏览商品、下单、查看订单（`apps/web` + `product` / `order` tRPC）。
3. 管理员在 `apps/admin` 维护用户、RBAC、系统配置、商品与订单。

工程化能力：Biome、Vitest、Playwright、`pnpm agent:gate`、Docker Compose、Agent 任务编排。

> **已移除**：英语口语 ASR 转写、访客 `/try`、录音上传、BullMQ 转写队列、`packages/asr`。

---

## 2. 系统全景

```mermaid
flowchart LR
  U[用户浏览器] --> W[Web / Admin\nNext.js 15]
  W -->|tRPC /api/trpc| A[API\nFastify + tRPC]
  A --> PG[(PostgreSQL)]
  W -.->|可选| WK[Worker\n当前 idle]
```

---

## 3. Monorepo 分层

| 路径 | 职责 |
|------|------|
| `apps/web` | 用户端：商品、订单、账户 |
| `apps/admin` | 管理端：RBAC、系统、商品/订单管理 |
| `apps/api` | tRPC：`user`、`product`、`order`、`rbac`、`system` |
| `apps/worker` | 占位进程（无当前业务消费） |
| `packages/shared` | Schema、ROUTES、RBAC 常量 |
| `packages/db` | Prisma |
| `packages/trpc` | AppRouter 类型 |

---

## 4. 关键数据流

### 4.1 商品下单

```mermaid
sequenceDiagram
  participant FE as Web
  participant API as API
  participant DB as PostgreSQL
  FE->>API: product.list / product.get
  API->>DB: 查询 products
  FE->>API: order.create
  API->>DB: 写入 orders
  FE->>API: order.listMy
```

### 4.2 鉴权

- Web/Admin：NextAuth Credentials → JWT cookie。
- API：`plugins/auth` 解密 cookie → `ctx.user`。
- 受保护 procedure：`protectedProcedure`。

---

## 5. 架构硬约束

- Schema 只在 `packages/shared`。
- 业务 API 只走 tRPC。
- 前端经 `lib/trpc`，禁止裸调 `/trpc`。
- Prisma 只用 `@repo/db` 单例。
- env 经各应用 `config/env.ts`。

---

## 6. 本地开发

```bash
pnpm install
pnpm db:generate
docker compose -f docker-compose.dev.yml up -d postgres   # 开发仅 postgres
pnpm --filter @app/api dev
pnpm --filter @app/web dev
```

管理端：`pnpm --filter @app/admin dev`。

---

## 7. 质量与 Agent

- 门禁：`pnpm agent:gate`
- 范围：`pnpm agent:scope:auto` → `pnpm agent:scope:<scope>`
- 流程：`agents/workflow.md`

---

## 8. 部署

见根目录 `DEPLOYMENT.md`、`docs/DEPLOYMENT_CHECKLIST.md`。冒烟建议：注册 → 登录 → 访问 `/products` → 下单 → 查看 `/orders`。

---

## 9. 延伸阅读

| 文档 | 内容 |
|------|------|
| `ARCHITECTURE.md` | 项目级架构入口 |
| `apps/web/ARCHITECTURE.md` | 用户端细节 |
| `apps/api/README.md` | API 模块 |
| `docs/LEARNING_GUIDE.md` | 新人阅读路径 |
| `agents/README.md` | Agent 导航 |
