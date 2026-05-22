---
name: backend-api-worker
description: Implements or modifies Fastify + tRPC backend in apps/api and the apps/worker placeholder process for this monorepo: Prisma via @repo/db, Zod from @repo/shared, Auth.js cookie verification. Use when editing apps/api, apps/worker, tRPC procedures, or server-side env validation.
---

# 本仓库后端 Skill（`apps/api` + `apps/worker`）

## 先读约定

- 细则见 [`.cursor/rules/backend.mdc`](../../rules/backend.mdc)；全局禁令与栈见根目录 [`AGENTS.md`](../../../AGENTS.md) 与 [`ARCHITECTURE.md`](../../../ARCHITECTURE.md)。

## 职责边界

| 目录 | 职责 |
|------|------|
| `apps/api` | Fastify：健康检查、**tRPC** 业务入口（`user`、`product`、`order`、`rbac`、`system`） |
| `apps/worker` | **当前 idle 占位**；无队列消费。扩展异步任务时在此实现 Worker |

> 历史 ASR 转写链路已移除；勿再引用 `getTask`、上传转写等旧 procedure。

## `apps/api` 必守

1. **业务只走 tRPC**；允许的直挂路由仅限 **`GET /healthz`**、`/trpc/*`。
2. **分层**：`modules/<domain>/*.router.ts` 薄编排；`*.service.ts` 承载 Prisma 与业务逻辑；`*.schema.ts` 仅 re-export `packages/shared/schemas/<domain>`。
3. **鉴权**：`protectedProcedure` / `publicProcedure`；会话来自 `plugins/auth.ts`。
4. **入参**：`.input(...)` 使用 `@repo/shared` Zod schema。
5. **环境变量**：只读 `src/config/env.ts` 的 `env`。
6. **`ctx` 依赖**：通过 `ctx.user`、`ctx.prisma`、`ctx.log`、`ctx.reqIp` 访问，router 不直连外部资源。

## 当前 AppRouter 挂载（`trpc/root.ts`）

```text
user | rbac | system | product | order
```

新增域时在 `root.ts` 注册对应 router。

## 新增 tRPC 能力顺序

1. `packages/shared/src/schemas/`  
2. Prisma（如需）+ migrate  
3. `modules/<domain>/`：`*.schema.ts`（re-export）+ service + router  
4. `trpc/root.ts` 挂载  

## `apps/worker` 必守

- 当前仅占位日志进程；新增队列时再引入 BullMQ + `@repo/db`。
- 禁止增加 HTTP 业务面。

## 常用命令

```bash
pnpm --filter @app/api dev
pnpm --filter @app/api test
pnpm --filter @app/worker dev
pnpm db:migrate          # schema 变更后
pnpm agent:scope:auto && pnpm agent:scope:api   # 改 api 后（I.0）
pnpm agent:gate
```

## 自检

- [ ] 是否误加业务 REST？  
- [ ] 新入参是否在 `@repo/shared`？  
- [ ] router 是否仍「薄」、逻辑在 service？  
- [ ] `TRPCError` / `env` 是否符合规范？  
- [ ] 有落库时是否完成 `pnpm agent:scope:auto` → `pnpm agent:scope:<scope>`？
