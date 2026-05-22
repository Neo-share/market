# 项目技术基线

本文件用于给 Agent 提供「可执行的速览基线」；系统目标、分层职责与关键链路以仓库根目录 `ARCHITECTURE.md` 为准。

---

## 1. 核心技术栈

| 层 | 选型 |
|---|---|
| 语言 | TypeScript 5.7 strict |
| 运行时 | Node >= 20 |
| 包管理 | pnpm workspaces + Turborepo |
| 用户端 | Next.js 15 + React 19 + Tailwind + shadcn/ui（`apps/web`） |
| 管理端 | Next.js 15（`apps/admin`） |
| 后端 | Fastify 5 + tRPC v11 + Prisma 6 |
| 数据库 | PostgreSQL 16 |
| 鉴权 | Auth.js v5（JWT） |
| 测试 | Vitest + Playwright |
| 规范 | Biome |
| Agent 执行控制 | `agents/agent-orchestration.tasks.yaml` + `pnpm agent:scope:*` + `pnpm agent:gate` |

---

## 2. Monorepo 目录约定

```text
apps/
  web/      用户端 Next.js
  admin/    管理端 Next.js
  api/      Fastify + tRPC 后端
  worker/   后台占位进程（当前无业务队列）
packages/
  shared/   跨端 schema/常量/类型
  db/       Prisma schema + 单例 client
  trpc/     AppRouter 类型导出（type-only）
  config/   共享 TS 配置
infra/
  nginx/    反向代理
  docker/   镜像构建
```

---

## 3. 包与依赖约束

- 内部包统一 `@repo/*` 命名。
- 应用层依赖内部包使用 `workspace:*`。
- `@repo/trpc` 只用于类型，不能作为运行时依赖。

---

## 4. 架构原则

- Schema 单一事实源：`packages/shared/schemas`。
- API 业务接口统一 tRPC。
- 前端调用后端统一通过各应用的 `lib/trpc`。
- 数据库访问统一 `@repo/db` 单例。
- 与 `ARCHITECTURE.md` 不一致时，以 `ARCHITECTURE.md` 为准并尽快同步。
