# Production Deployment Runbook

本文档用于把本 monorepo 以 Docker Compose 方式部署到 VPS。

## 1. 前置条件

- 服务器：Ubuntu 22.04+ / Debian 12+
- 已安装：Docker、Docker Compose v2、`openssl`
- 域名已解析（示例：`app.example.com`）
- 已准备 `.env`（可基于 `.env.example`）

## 2. 必填环境变量

至少设置：

- `NODE_ENV=production`
- `AUTH_SECRET`（`openssl rand -base64 32`）
- `AUTH_URL=https://<你的域名>`
- `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB`
- `DATABASE_URL`（与 Postgres 一致）
- `HTTP_PORT=80`

可选：

- `SENTRY_DSN`（API 错误上报）

## 3. 首次上线步骤

```bash
docker compose up -d --build
docker compose ps
docker compose logs -f api
```

健康检查：

```bash
curl -f http://127.0.0.1/api/healthz
```

业务冒烟：

- 打开 `https://<域名>/register` 注册
- 登录后访问 `/products`
- 下单并在 `/orders` 查看订单

## 4. TLS（Certbot）

1. 先以 80 端口可访问运行；
2. 宿主机签发证书（替换域名与邮箱）；
3. 切换 `infra/nginx/nginx.tls.conf` 并挂载 `letsencrypt` 卷。

## 5. 数据库备份与恢复

- 备份：`ops/backup-postgres.sh`
- 恢复：`ops/restore-postgres.sh`

## 6. 版本升级

```bash
git pull
docker compose up -d --build
docker compose exec api pnpm --filter @repo/db prisma:migrate:deploy
./ops/check-stack.sh
```

## 8. 遗留说明

Compose 已精简为 `postgres` + `api` + `web` + `worker`（占位）+ `nginx`。**新环境**使用新数据库并按当前 Prisma schema 初始化即可；无需从含 ASR 转写功能的旧版本升级。
