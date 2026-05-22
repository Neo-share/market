# `apps/worker` 架构说明

---

## 1. 应用定位

`@app/worker` 是独立于 Web/API 的后台进程。**当前为 idle 占位**：英语口语/ASR 转写能力已移除，进程启动后记录日志并等待 SIGTERM，不消费队列、不访问数据库。

保留该包是为了 monorepo 结构与后续异步任务扩展（如订单通知、批处理等）。

---

## 2. 目录结构

```text
apps/worker/src/
├── index.ts          # 占位入口
├── logger.ts         # pino
├── config/env.ts     # 最小 env（NODE_ENV）
└── __tests__/        # 包级 smoke 测试
```

---

## 3. 约束

- 不增加 HTTP 业务面。
- 日志用 pino，禁止 `console.log` 进入提交。
- 新增队列消费时：复用 `@repo/db`、`@repo/shared` 常量，在 `index.ts` 注册 Worker。

---

## 4. 常用命令

```bash
pnpm --filter @app/worker dev
pnpm --filter @app/worker test
pnpm --filter @app/worker typecheck
```

---

与 `ARCHITECTURE.md`、`AGENTS.md` 冲突时以代码与全局约定为准。
