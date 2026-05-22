# Production Deployment Checklist

Docker Compose 部署检查清单（与当前商品/订单业务对齐）。

## 1. Preflight

- Docker Engine + Compose 已安装
- DNS 指向 VPS
- `.env` 已配置：
  - `AUTH_SECRET`（≥32 字符）
  - `DATABASE_URL`
  - `AUTH_URL`（生产 HTTPS 域名）

## 2. First Deploy

```bash
pnpm install
pnpm db:generate
docker compose up -d --build
docker compose ps
```

## 3. Database Migration

```bash
docker compose exec api pnpm --filter @repo/db prisma:migrate:deploy
```

新环境使用新数据库并按当前 Prisma schema 初始化即可。

## 4. Health Checks

```bash
curl -f http://127.0.0.1/healthz
curl -f http://127.0.0.1/api/healthz
```

## 5. Smoke Test

- [ ] `/register` 注册成功
- [ ] `/login` 登录成功
- [ ] `/products` 展示商品列表
- [ ] 下单后 `/orders` 可见订单
- [ ] 管理端（若部署）超管可登录 `apps/admin`

## 6. TLS

见 `DEPLOYMENT.md` 第 4 节。

## 7. Backup

cron 执行 `ops/backup-postgres.sh`（建议每日，保留 7–14 天）。

## 8. 升级说明

**新环境**使用新数据库初始化，无需从含 ASR 转写功能的旧版本升级。
