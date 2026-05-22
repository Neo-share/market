# `pnpm db:migrate` 故障说明与处理（Prisma）

本文记录在本仓库执行 `pnpm db:migrate` 时的典型报错、原因与解决方式，便于本地与 CI 对照排查。

---

## S0 复现信息（示例）

- **命令**：`pnpm db:migrate`（实际等价于 `packages/db` 下 `dotenv -e ../../.env -- prisma migrate dev`）
- **数据源**：由仓库根目录 `.env` 中的 `DATABASE_URL` 决定（默认常见写法为连接本机 PostgreSQL）
- **本仓库复现报错**（当前环境）：

```text
Error: P1001: Can't reach database server at `localhost:5432`
Please make sure your database server is running at `localhost:5432`.
```

---

## 一、P1001：无法连接数据库服务器

### 原因说明

Prisma 在应用迁移前需要连上 PostgreSQL。`P1001` 表示在 `DATABASE_URL` 指定的主机与端口上**建连失败**，常见情况包括：

1. **本机未启动 PostgreSQL**（最常见）：例如未执行 Docker Compose 或未安装/未启动本地 Postgres 服务。
2. **端口被占用或未映射**：期望 `5432`，但实际服务监听在其他端口，或容器未把 `5432` 映射到宿主机。
3. **`DATABASE_URL` 与真实环境不一致**：主机写成了 `postgres`（Docker 网络内主机名）却在宿主机直接跑 `migrate`，或 URL 指向错误库名/密码。
4. **防火墙 / VPN / 安全软件**拦截对本机 `5432` 的访问（相对少见）。

### 解决方式

#### 1）使用本仓库开发 Compose 启动 Postgres（推荐）

仓库根目录存在 `docker-compose.dev.yml`，其中 `postgres` 将容器 `5432` 映射到宿主机 `5432`，库名默认 `app`、用户 `app`、密码 `app`（与文件内 `environment` 一致）。

```bash
# 于仓库根目录执行
docker compose -f docker-compose.dev.yml up -d postgres
```

等待健康检查通过后再执行：

```bash
pnpm db:migrate
```

若 `.env` 中 `DATABASE_URL` 与上述默认不一致，请改为与 Compose 中 `POSTGRES_*` 一致，例如：

```text
postgresql://app:app@localhost:5432/app?schema=public
```

（勿将真实生产密码提交到版本库。）

#### 2）使用本机已安装的 PostgreSQL

- 确保服务已启动且监听 `DATABASE_URL` 中的端口。
- 已创建数据库与用户，且 URL 中的账号有建表/迁移权限。

#### 3）核对 `DATABASE_URL`

- 在**宿主机**执行 `pnpm db:migrate` 时，主机名一般为 `localhost` 或 `127.0.0.1`，而不是 Compose 服务名 `postgres`（后者仅在同一 Docker 网络内的容器之间解析）。

### 验证是否已恢复连通

任选其一：

```bash
# 已安装 psql 时
psql "$DATABASE_URL" -c 'select 1'

# 或仅检测端口（无 psql 时）
nc -zv localhost 5432
```

连通后再执行 `pnpm db:migrate`。

---

## 二、其他常见迁移相关错误（备忘）

| 现象 | 可能原因 | 处理方向 |
|------|----------|----------|
| `P3009` / migrate 与 DB 状态冲突 | 迁移历史与数据库不一致 | 使用团队约定的修复流程，勿在生产库上随意 `migrate resolve`；开发库可结合 `prisma migrate status` 排查 |
| `Shadow database` 相关错误 | `prisma migrate dev` 需要创建影子库 | 检查 DB 用户是否有 `CREATEDB` 权限或使用文档推荐的本地开发库配置 |
| 迁移 SQL 执行失败 | 对象已存在、权限不足等 | 阅读 Prisma 输出的具体 SQL 与 PG 报错码，针对性改迁移或清理开发库 |

具体问题以终端完整输出为准。

---

## 三、相关仓库命令

| 命令 | 用途 |
|------|------|
| `pnpm db:migrate` | 开发环境：`prisma migrate dev`（需 DB 可达） |
| `pnpm db:migrate:deploy` | 部署/CI：仅应用已有迁移，不交互生成 |
| `pnpm db:generate` | 根据 `schema.prisma` 生成 Client（不连库也可执行） |
| `pnpm db:seed` | 在 DB 可达时写入种子数据 |

---

## 修订记录

| 日期 | 说明 |
|------|------|
| 2026-05-15 | 初版：记录 `P1001` 与本地 Postgres / `DATABASE_URL` 排查步骤 |
