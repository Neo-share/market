---
name: start-services
description: 交互式启动本项目的开发服务。当用户说"启动服务"、"跑起来"、"start dev"、"启动开发环境"、"run services"时触发。引导用户选择 Docker 基础服务与 Node.js 应用（api/web/admin/worker）。
---

# 交互式启动服务

## 服务清单

### Docker 基础服务（docker-compose.dev.yml）

| 服务 | 说明 | 端口 |
|------|------|------|
| `postgres` | 主数据库（**开发最小集，仅此即可**） | 5432 |

### Node.js 应用（pnpm dev）

| 服务 | 说明 | 端口 |
|------|------|------|
| `api` | Fastify + tRPC | `.env` 中 `API_PORT`（默认 **3001**） |
| `web` | 用户端 Next.js（商品/订单） | `.env` 中 `PORT`（默认 **3000**） |
| `admin` | 管理端 Next.js（RBAC/系统/商品订单管理） | `ADMIN_PORT`（默认 **3002**，可选） |
| `worker` | 占位进程（无业务队列） | — |

## 启动工作流

### 问题 1：Docker

- `postgres` — **推荐默认**
- `none-docker` — 跳过（需自备 `DATABASE_URL`）

```bash
# 任选其一
pnpm docker:up
docker compose -f docker-compose.dev.yml up -d postgres
```

首次或 schema 变更后：`pnpm db:migrate`（或 `pnpm db:push` 仅本地快速试验）。

### 问题 2：Node.js 应用

- `api` + `web` — **日常 C 端开发最小集**（商品列表/详情、下单、订单）
- `admin` — 管理端按需：`pnpm --filter @app/admin dev`
- `worker` — 一般不必启动
- `all-apps` — `pnpm dev`（turbo 并行 api/web/worker）；**admin 需单独** `pnpm --filter @app/admin dev`

### 汇报模板

```
已启动：
- postgres → localhost:5432
- api → http://localhost:3001
- web → http://localhost:3000
- admin → http://localhost:3002（若已启）
```

## 注意事项

- 依赖根目录 `.env`（从 `.env.example` 复制并填写 `AUTH_SECRET`、`DATABASE_URL`）。
- `API_INTERNAL_URL` 供 web/admin 服务端 tRPC 直连 api（默认 `http://localhost:3001`）。
- 历史 ASR / MinIO / Redis / Whisper 已从 compose 移除；`REDIS_URL` 在 env 中保留默认值，当前业务无队列消费。
