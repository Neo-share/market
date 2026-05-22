---
name: file-splitting
description: 指导在 apps/web 中对复杂页面进行文件拆分，将 page.tsx 中的类型、常量、纯工具函数、子组件按约定目录结构抽离到同级子模块。适用于 page.tsx 超过 200 行、组件逻辑混杂、或需要复用部分子模块的场景。触发词：文件拆分、page 太大、拆组件、拆子模块。
---

# `apps/web` 页面文件拆分规范

## 目标

将臃肿的 `page.tsx` 拆分为职责单一、易维护的子模块，保持同目录 co-location（不跨目录复用时不上移）。

## 拆分触发条件

| 情形 | 行动 |
|------|------|
| `page.tsx` > 200 行 | 考虑拆分 |
| 单个函数/组件逻辑复杂且可独立测试 | 必须拆 |
| 多处使用同一类型/常量 | 必须拆 |
| 子组件渲染逻辑 > 80 行 | 独立 `.tsx` |
| Client 交互块（mutation、表单）与 RSC 数据拉取混在同一文件 | 拆出 Client 子组件（如 `BuyButton.tsx`） |

## 标准目录结构

```
app/<route>/
├── page.tsx              # 入口：RSC 数据拉取 + 顶层 JSX 骨架
├── types.ts              # 局部 TypeScript 类型（仅页面内使用）
├── constants.ts          # 魔法值常量（状态文案映射、轮询间隔等）
├── lib/
│   └── helpers.ts        # 纯工具函数（无 React，可单独测试）
├── BuyButton.tsx         # Client 子组件（示例：下单 mutation）
└── <feature-component>.tsx   # 其他独立子组件
```

> 参考：`app/(protected)/products/[id]/`（`page.tsx` + `BuyButton.tsx`）；订单详情若增长可按同模式加 `constants.ts` / 子组件。

## 各层职责

### `page.tsx` — 编排层（多为 Server Component）

- `await params` / `await searchParams` 后调用 `(await api()).*` 拉数
- 仅负责顶层 JSX 骨架（`<Card>`、grid 布局）
- Client 交互（按钮 mutation、表单）下沉到 `'use client'` 子组件
- **禁止**在此内联大段业务逻辑或 100+ 行子组件
- 文件头用 JSDoc 注释说明子模块引用：
  ```ts
  /**
   * 商品详情页（RSC）
   * 下单交互见同目录 `BuyButton.tsx`。
   */
  ```

### `types.ts` — 类型层

- 只放页面内部专属类型（不跨页面复用的）
- 跨全局复用的类型放 `@repo/shared`，勿重复定义
- 每个类型加 JSDoc 解释用途

### `constants.ts` — 常量层

- 纯数字/字符串/布尔魔法值，或页面内 `Record` 映射（如订单状态文案）
- 每个常量加行内注释说明含义
- **不放** 从 `@repo/shared` 导入的常量（直接在使用处导入）

### `lib/helpers.ts` — 工具函数层

- **纯函数**（无副作用、无 React 依赖、无状态）
- 可接受 `@repo/shared` 类型，但不依赖 React hooks
- 适合单元测试，复杂逻辑需加算法注释
- 多个工具函数可按语义分为多个文件（`lib/format.ts`、`lib/order-status.ts`）

### `<component>.tsx` — 子组件层

- 用 kebab-case 或 PascalCase 文件名（现有：`BuyButton.tsx`）
- 组件名用 PascalCase 导出（`export function BuyButton`）
- Client 组件文件顶行 `'use client'`
- props 接口定义在同文件顶部（小组件）或单独 `types.ts`（大组件）
- 回调 props 用 `onXxx` 命名约定

## 导入规则

```ts
// ✅ 正确：同目录子模块用相对路径
import { ORDER_STATUS_LABELS } from './constants'
import { BuyButton } from './BuyButton'
import { formatOrderLine } from './lib/helpers'
import type { OrderDetailView } from './types'

// ✅ 正确：共享包用 @repo/shared
import { ROUTES } from '@repo/shared'
import type { OrderOutput } from '@repo/shared'

// ❌ 禁止：跨页面路由直接引用另一个 route 的内部子模块
import { SomeHelper } from '../other-route/lib/helpers'
```

## 何时不拆

- 组件/函数只有 10-30 行且仅被 `page.tsx` 单次使用 → 留在 `page.tsx`
- 工具函数已在 `@repo/shared` 中有对应实现 → 直接导入，不重复写

## 拆分流程

```
拆分任务追踪：
- [ ] 1. 识别所有类型 → 移至 types.ts
- [ ] 2. 识别所有常量 → 移至 constants.ts
- [ ] 3. 识别纯工具函数 → 移至 lib/helpers.ts
- [ ] 4. 识别 Client 交互与独立子组件 → 各自独立 .tsx（含 'use client'）
- [ ] 5. page.tsx 只剩 RSC 编排层，验证无 TypeScript 报错
- [ ] 6. 确认所有 import 路径正确
```

## 完整示例索引

| 路由 | 文件 | 职责 |
|------|------|------|
| `products/[id]/` | `page.tsx` | `await params` + `product.get` + 布局 |
| `products/[id]/` | `BuyButton.tsx` | `order.create` mutation + toast |
| `orders/[id]/` | `page.tsx` | `order.get` + 状态展示（可后续拆 constants） |
