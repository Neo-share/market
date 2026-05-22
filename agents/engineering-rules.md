# 工程约束与命名规范

---

## 1. 核心工程约束（违者必改）

1. 单一事实源：请求/响应 schema 必须定义在 `packages/shared/schemas`。
2. tRPC-only：`apps/api` 禁止新增业务 REST 路由（基础设施路由除外）。
3. 前端调用约束：禁止 `fetch('/trpc/...')` 或裸 axios 调 tRPC。
4. Prisma 单例：禁止在 app 内 `new PrismaClient()`。
5. 业务分层：procedure 只编排，业务逻辑放 `service`。
6. 环境变量：统一通过 `src/config/env.ts` + Zod 校验导出 `env`。
7. 错误处理：后端统一 `TRPCError` 或 `AppError`。
8. 日志：使用 pino，禁止提交 `console.log`。
9. 类型安全：避免 `any`，优先 `unknown` + 类型守卫。
10. 数据访问：禁止手写 SQL，统一 Prisma。

---

## 2. 命名规范

- Zod Schema：`PascalCaseSchema`
- 推导类型：`XxxInput` / `XxxOutput`
- tRPC Router 文件：小写单数（如 `product.ts`），导出 `productRouter`
- React 组件：`PascalCase.tsx`
- Hook：`useXxx.ts`
- 常量：`UPPER_SNAKE_CASE`

---

## 3. 前端补充约束

- 以 Tailwind + 组件复用为主。
- **UI 组件默认 shadcn/ui**：新增交互控件（表单、按钮、弹层、菜单、Tabs 等）时，**优先**使用 `apps/web/components/ui/` 中已有 shadcn 组件，或在工作目录 `apps/web` 执行官方 CLI（如 `pnpm dlx shadcn@latest add <component>`）生成到 `components/ui` 再引用；避免在业务里从零手写一套等效的可访问控件。确需自定义时放在 `components/`（非 `ui/`）并注明与 shadcn 的关系或例外原因。仓库已存在 `apps/web/components.json`（`init -y -d` 对齐）；当前栈为 **Tailwind 3.x**，**勿**在 `globals.css` 引入仅 Tailwind 4 支持的 `shadcn/tailwind.css`（`@theme` / `@custom-variant`），以免 PostCSS 失败。
- **模态 / 确认类对话框**：默认使用 **Radix UI**（如 `@radix-ui/react-alert-dialog`）；业务确认勿用 `window.confirm` / `alert` / `prompt`。已有封装：`@/components/confirm-dialog` 的 `ConfirmDialog`（视口居中）；若 shadcn 已提供 `alert-dialog` 组件，优先对齐该封装而非重复造轮子。
- 表单校验优先复用 shared schema，禁止页面内重复声明业务 schema。
- 错误 toast 优先展示真实错误信息，避免泛化硬编码文案。

---

## 4. 后端补充约束

- 外部资源访问（Prisma/Redis/OSS）放 service/infra，不放 router/procedure。
- 鉴权统一中间件处理，避免各 procedure 重复逻辑。
