---
name: pm-to-implementation
description: Translates product-manager-style requirements into concrete frontend, backend, and shared-schema work for this monorepo (web/admin/api). Use when the user describes features in product language, acceptance criteria, user stories, or asks to turn PM specs into implementation without a technical ticket.
---

# 产品经理需求 → 全栈实现（本仓库）

## 何时启用

用户在用**产品视角**提需求，并期望得到**可落地的代码改动**时，先读本 Skill，再读 `AGENTS.md` 与 `ARCHITECTURE.md`。

## 核心原则

1. **先对齐交付物**：复述「用户能做什么 / MVP 边界」。
2. **单一事实源**：`packages/shared` Zod schema。
3. **接口形态**：业务走 tRPC；C 端经 `apps/web/lib/trpc`，管理端经 `apps/admin/lib/trpc`。
4. **分层**：procedure 编排 → `modules/<domain>/*.service.ts`。
5. **环境变量**：各应用 `config/env.ts`（Zod 校验）。
6. **异步任务**：若需后台处理，在 `apps/worker` 扩展（当前为占位进程；历史 ASR 已移除）。

## 需求拆解清单

- [ ] **用户与鉴权**：C 端 / 管理端 / 权限码（`rbac`）？
- [ ] **入口**：`ROUTES` 新路由还是改现有页？
- [ ] **数据**：Prisma 是否变更（`packages/db`）？
- [ ] **契约**：`packages/shared/src/schemas/` 扩展？
- [ ] **后端**：`apps/api` 新 procedure（挂到 `trpc/root.ts`）？
- [ ] **前端**：`apps/web` 和/或 `apps/admin` 页面与状态？
- [ ] **验收**：2～3 条可手动验证步骤。
- [ ] **门禁**：改完后 `pnpm agent:scope:auto` → `pnpm agent:scope:<scope>` + `pnpm agent:gate`。

## 产品话术 → 技术落点

| 产品表述 | 典型落点 |
|----------|----------|
| 商品列表/详情 | `product.list`、`product.get`、`apps/web/.../products/` |
| 一键下单 | `order.create` schema、`BuyButton`（Client mutation）、`order.service` 校验库存/价格 |
| 我的订单 | `order.listMy`、`order.get`、`apps/web/.../orders/` |
| 管理端商品/订单 CRUD | `apps/admin` + `product` / `order` / `system` procedure |
| 用户/角色/权限 | `rbac.*`、`apps/admin` 工作台 |
| 登录/注册 | Auth.js、`user.register`、C 端 `protectedProcedure` |

## 示例

**用户说**：「登录用户可以在商品详情页一键下单。」

**Agent 应想到**：

1. `OrderCreateInputSchema` 是否已在 `@repo/shared`；若无先补 shared。
2. `apps/api/modules/order/order.service.ts` 创建订单与库存校验。
3. `apps/web/app/(protected)/products/[id]/BuyButton.tsx` 调用 `trpc.order.create.useMutation`。
4. 成功后 toast + 跳转 `ROUTES.orders` 或订单详情。
5. RSC 详情页 `await params` 后 `api().product.get`（Next.js 15 约定）。

## 关联 Skill

| Skill | 用途 |
|-------|------|
| `web-frontend` | C 端页面、tRPC Client/Server、shadcn |
| `backend-api-worker` | procedure、service、Prisma |
| `file-splitting` | 复杂 `page.tsx` 拆分 |
| `workflow-driven-requirements` | 须走 S0–S5 与门禁时启用 |
