# 本仓库学习指南

> 面向已熟悉 React/TypeScript 的同学，按模块阅读代码。系统目标见 [ARCHITECTURE.md](../ARCHITECTURE.md)。

---

## 学前须知

**当前产品能力**：用户端商品/订单 + 管理端 RBAC/系统配置。**不再包含**口语录音、ASR 转写、访客试用页。

**建议先读**：

1. [AGENTS.md](../AGENTS.md) — 强制约束摘要  
2. [ARCHITECTURE.md](../ARCHITECTURE.md) — 分层与数据流  
3. [apps/web/ARCHITECTURE.md](../apps/web/ARCHITECTURE.md) — 用户端结构  

---

## 阶段 1 — 跑通本地

```bash
pnpm install
cp .env.example .env   # 若存在，填 DATABASE_URL、AUTH_SECRET
docker compose -f docker-compose.dev.yml up -d postgres
pnpm db:migrate
pnpm db:seed
pnpm --filter @app/api dev
pnpm --filter @app/web dev
```

浏览器：注册 → 登录 → `/products`。

---

## 阶段 2 — 用户端（apps/web）

| 主题 | 文件 |
|------|------|
| 首页与 redirect | `app/page.tsx` |
| 受保护布局 | `app/(protected)/layout.tsx`、`components/protected-shell.tsx` |
| 商品 | `app/(protected)/products/` |
| 订单 | `app/(protected)/orders/` |
| tRPC 客户端 | `lib/trpc/Provider.tsx`、`lib/trpc/shared.ts` |
| 登录 | `auth.ts`、`app/login/page.tsx` |
| 路由常量 | `packages/shared/src/constants/index.ts`（`ROUTES`） |

---

## 阶段 3 — 后端（apps/api）

| 主题 | 文件 |
|------|------|
| 入口 | `src/server.ts`、`src/app.ts` |
| tRPC 聚合 | `src/trpc/root.ts` |
| 鉴权 | `src/plugins/auth.ts`、`src/trpc/trpc.ts` |
| 商品 | `src/modules/product/` |
| 订单 | `src/modules/order/` |
| 用户 | `src/modules/user/` |

契约：`packages/shared/src/schemas/product.ts`、`order.ts`、`user.ts`。

---

## 阶段 4 — 数据与 RBAC

| 主题 | 文件 |
|------|------|
| Prisma | `packages/db/prisma/schema.prisma` |
| Seed | `packages/db/prisma/seed.ts` |
| 权限码 | `packages/shared/src/rbac.ts` |
| 管理端 | `apps/admin/app/admin/` |

---

## 阶段 5 — 测试与门禁

```bash
pnpm agent:gate
pnpm --filter @app/api test
pnpm test:e2e:critical   # 需本地 web+api 与 Playwright 环境
```

E2E 冒烟：`tests/e2e/app-smoke.spec.ts`（首页/商品鉴权 + healthz）。

---

## 阶段 6 — Agent 工作流

- `agents/workflow.md` — S0–S5  
- `agents/engineering-rules.md` — 工程硬约束  
- `.cursor/skills/workflow-driven-requirements/SKILL.md` — 按工作流交付  

---

## 已废弃文档（勿作实现依据）

以下文档描述已删除的口语/转写功能，仅作历史参考或应删除：

- ~~`docs/TECH_SHARE_英语口语识别平台.md`~~（已删除）
- ~~`docs/spec/TRY_TRANSCRIPT_PLAYER_MARKS_SPEC.md`~~（已删除）

新需求请以 `ARCHITECTURE.md` 与 `packages/shared` 契约为准。
