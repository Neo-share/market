# `@app/api` — HTTP API 服务

Monorepo 中的 **Fastify 后端进程**：提供 **tRPC** 业务接口与健康检查。数据库访问经 `@repo/db`，契约经 `@repo/shared`。

---

## 技术栈

| 类别 | 说明 |
|------|------|
| 运行时 | Node 20+，ESM |
| Web 框架 | Fastify 5 |
| 业务 API | tRPC v11 + superjson |
| 数据 | Prisma（`@repo/db`）、Zod（`@repo/shared`） |
| 鉴权 | Auth.js v5 会话 cookie（`plugins/auth.ts`） |

---

## 目录结构

```text
apps/api/src/
├── server.ts           # listen、优雅退出
├── app.ts              # Fastify 插件 + tRPC + /healthz
├── config/env.ts       # Zod 环境变量
├── plugins/auth.ts     # 解析 session → request.user
├── trpc/               # context、procedures、root
└── modules/
    ├── user/
    ├── product/
    ├── order/
    ├── rbac/
    └── system/
```

---

## 路由约定

- **业务**：仅 tRPC（前缀 `TRPC_PATH`，通常 `/trpc`）。
- **基础设施**：`GET /healthz`。
- **禁止**新增 REST 业务路由。

---

## 环境变量（`config/env.ts`）

- `NODE_ENV`、`API_PORT`
- `DATABASE_URL`、`REDIS_URL`（保留字段，当前业务不依赖队列）
- `AUTH_SECRET`、`AUTH_URL`

---

## 常用脚本

```bash
pnpm --filter @app/api dev
pnpm --filter @app/api test
pnpm --filter @app/api typecheck
pnpm --filter @app/api build
```

---

## 扩展新 domain

1. `packages/shared/schemas/<domain>.ts`
2. 如需持久化：`packages/db/prisma/schema.prisma` + migrate
3. `modules/<domain>/*.service.ts` + `*.router.ts`
4. 挂载到 `trpc/root.ts`
5. 前端经 tRPC 调用
