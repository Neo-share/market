# `apps/web` 架构说明

本文描述 `@app/web` 的职责、目录结构与数据流。全局架构见根目录 `ARCHITECTURE.md`。

---

## 1. 应用定位

`apps/web` 是 **用户端** Next.js 15 应用，提供：

- 首页、登录/注册
- 商品浏览与详情、下单
- 我的订单、个人中心、消息中心（占位）

业务 JSON 统一经 tRPC；禁止裸 `fetch('/trpc/...')`。

---

## 2. 技术栈

| 类别 | 选型 |
|------|------|
| 框架 | Next.js 15 App Router、React 19 |
| 样式 | Tailwind、shadcn/ui（`components/ui/`） |
| 会话 | Auth.js v5（Credentials + Prisma Adapter） |
| 数据 | tRPC v11 + TanStack Query + superjson |
| 共享 | `@repo/shared`（ROUTES、Zod schema）、`@repo/db`（Auth） |

---

## 3. 目录结构（要点）

```text
apps/web/
├── app/
│   ├── layout.tsx              # 根布局：Session + tRPC + Theme
│   ├── page.tsx                # 首页（未登录展示入口，已登录 redirect /products）
│   ├── login/、register/
│   └── (protected)/            # 需登录
│       ├── layout.tsx          # auth() + ProtectedShell
│       ├── products/           # 商品列表与详情
│       ├── orders/             # 订单列表与详情
│       ├── account/            # 个人中心
│       └── messages/           # 消息占位
├── components/
│   ├── protected-shell.tsx   # 顶栏：商品 / 订单 / 消息
│   └── ui/                     # shadcn 基础组件
├── lib/trpc/                   # Client Provider + Server api()
└── auth.ts                     # NextAuth 配置
```

---

## 4. 路由与默认落地

| URL | 说明 |
|-----|------|
| `/` | 营销首页；已登录 → `/products` |
| `/login`、`/register` | 鉴权；默认 `callbackUrl` → `ROUTES.products` |
| `/products`、`/products/[id]` | 商品 |
| `/orders`、`/orders/[id]` | 订单 |

路径常量使用 `@repo/shared` 的 **`ROUTES`**。

---

## 5. tRPC 双通道

- **Client Component**：`trpc` from `@/lib/trpc/shared`，请求 `/api/trpc`（Next rewrites → Fastify）。
- **Server Component**：`api()` from `@/lib/trpc/server`，直连 `API_INTERNAL_URL/trpc` 并转发 cookie。

---

## 6. `next.config.mjs` rewrites

当前仅代理：

- `/api/trpc/*` → API
- `/api/healthz` → API

---

## 7. 常用命令

```bash
pnpm --filter @app/web dev
pnpm --filter @app/web build
pnpm --filter @app/web typecheck
```

---

*与 `AGENTS.md`、`.cursor/rules/frontend.mdc` 冲突时，以仓库全局约定为准。*
