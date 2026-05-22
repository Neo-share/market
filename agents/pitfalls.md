# 常见坑与规避

---

## 1. 包使用误区

- 把 `@repo/trpc` 当运行时包使用（错误）。  
  规避：仅 `import type { AppRouter }`。

---

## 2. Schema 扩展顺序错误

- 在前端先写 schema，再补后端/共享（错误）。  
  规避：顺序固定为 `shared -> api -> web`。

---

## 3. 后端层次越界

- 在 router/procedure 直接访问数据库或外部服务（错误）。  
  规避：外部访问统一放 `service` / `infra`。

---

## 4. 环境变量读取分散

- 在业务代码里到处 `process.env.X`（错误）。  
  规避：每个应用统一 `config/env.ts` 暴露 `env`。

---

## 5. 迁移后遗漏生成

- `db:migrate` 后未执行 `db:generate` 导致类型不同步。  
  规避：迁移完成后立即运行 `pnpm db:generate`。

---

## 6. 前端错误提示失真

- toast 只显示泛化固定文案，掩盖真实错误。  
  规避：优先展示真实错误消息，兜底文案保持简短。
