# 多 Agent 编排使用者指南

> 状态：补充/归档文档。  
> Agent 执行请优先遵循 `AGENTS.md` 与 `agents/workflow.md`；本文用于多 Agent 历史模板与编排细节参考。

本文面向**编排者**（人类 Overseer）：说明在 **`REQUIREMENTS_TEMPLATE.md` 已填完且逻辑闭环** 之后，如何用 Cursor **编排** AI 协助落地需求——复制开场白、合并分支、处理冲突。**Cursor 不会自动派单**，全过程由你选型并驱动。

> 本文是 `AI_WORKFLOW.md` 中阶段二（任务拆分）和阶段三（执行）的**操作细节手册**。如需了解整体工作流（双循环机制、黄金循环、集成测试、视觉验收），请先阅读 `AI_WORKFLOW.md`。

---

## 与黄金循环的关系

`AI_WORKFLOW.md` 定义了每个任务的执行模式（黄金循环），本文定义多个任务之间的协作模式。两者的关系：

```
AI_WORKFLOW.md 阶段三
    每个子任务独立走一次黄金循环
    ↕
MULTI_AGENT_WORKFLOW.md
    多个子任务之间如何分工、交接、合并
```

### 每个 Agent 在黄金循环中的职责

无论选择哪种 Agent 模式，每个子任务的执行 Agent 都要完成以下工作：

1. **读取开场白 + 交接块**，了解自己的范围和上一棒的产出
2. **按黄金循环执行**（见 `AI_WORKFLOW.md` 阶段三）：
   - 写意图（由你提供）→ 生成实现 → 内层循环自验证 → 外层循环你确认
3. **完成后输出交接块**（格式见附录 A），传递给下一棒或用于阶段四集成测试

### 集成任务（Integration Task）

在业务子任务开始之前，必须先完成集成任务，建立各子任务共同遵守的契约：

| 集成任务产出 | 说明 |
|------------|------|
| Zod schema（shared） | 前后端共同使用的数据类型，冻结后不允许单方面修改 |
| Prisma migration（db） | 数据库表结构变更 |
| tRPC stub 路由（api） | 有签名无实现，前端可直接调用类型，后端填充实现 |

集成任务完成并通过**冻结检查点**后，业务子任务才能开始（串行或并行）。

### 测试策略：每个 Agent 的职责

每个 Agent 在自己的范围内，必须保证：

| 测试类型 | 后端 Agent | 前端 Agent |
|---------|-----------|-----------|
| 类型检查 | `pnpm typecheck` 通过 | `pnpm typecheck` 通过 |
| 单元测试 | 纯函数、service 逻辑 | 工具函数、hooks |
| 集成测试 | API 接口、DB 操作 | tRPC 调用（MSW mock） |
| E2E 测试 | — | 主流程 + 异常状态 |
| 视觉测试 | — | 各视觉状态截图（候选基线） |

阶段四集成测试由编排者在所有子任务合并后触发，验证跨任务的联调是否正常。

---

---

## 编排者如何选型（三种用法）

先选定下面**一种**作为主路径（同一需求内不必永久固定，但切换会产生交接成本）：

| # | 名称 | 你要做的事（概要） | 详读 |
|---|------|---------------------|------|
| **1** | **单 Agent 串行** | 只开一个会话；由**一个** Agent 按仓库约定从 shared 一路做到 web | [类型 1](#类型-1单-agent-串行) |
| **2** | **多 Agent 串行** | 开**多个**会话（或 git worktree 多窗口）；子任务**严格按依赖依次**交接，合并后再解锁下一阶段 | [类型 2](#类型-2多-agent-串行) |
| **3** | **多 Agent 并行** | 多个会话；阶段 1 在主窗口把 **shared/db + tRPC stub 路由定稿冻结**，阶段 2 后端填充实现、前端用**真实 tRPC 类型 + MSW 拦截**同时推进，阶段 3 删除 MSW handler 合并 | [类型 3](#类型-3多-agent-并行) |

**三种关系**：**1** 与 **2** 的差别是「是否拆多个会话」；**3** 与 **2** 的差别是「后端与前端是否在墙钟时间上并行」。**3** 的阶段 1 仍是串行的（必须先冻结契约），见 [类型 3 · 三段式节奏](#三段式节奏)。

### 优缺点对比

| | 类型 1 | 类型 2 | 类型 3 |
|---|---|---|---|
| **优点** | 流程最简单，无交接成本；Agent 全程持有完整上下文；无分支冲突 | 各阶段 Agent 上下文聚焦；适合多人分工；worktree 隔离减少文件抢占 | 后端与前端同时推进，**墙钟时间最短**；前端用真实 tRPC 类型无漂移；阶段 3 只删 MSW handler |
| **缺点** | 单会话上下文有长度上限；总耗时最长；缺少检查点 | 须手动管理解锁→交接→下一阶段；合并冲突随阶段数增加；总墙钟时间与类型 1 相近 | 阶段 1 须同时写 stub 路由，工作量稍多；冻结检查点要求严格；MSW 需额外安装与配置 |
| **总耗时** | 最长 | 与类型 1 接近 | **最短** |
| **协调难度** | 最低 | 中 | **最高** |
| **适合** | 小需求、个人、上下文量可控 | 需求较大、多人分工、阶段边界清晰 | 工期压力大、契约可先于实现确定 |

---

## 类型 1：单 Agent 串行

**适合**：希望流程最简单、合并成本最低。

**你要做的事**：

1. 在一个 Cursor 会话里持续协作同一 Agent。  
2. 让 Agent 先阅读根目录 **`AGENTS.md`**，再按该文档约定实现（schema 先在 `packages/shared`，再 tRPC，再前端等）。  
3. 全流程在同一分支上迭代即可；无需下文「交接块」（无人接力）。

**说明**：单会话同样遵循全栈 **依赖顺序**（见 [类型 2 · 全栈依赖顺序](#全栈依赖顺序)），只是不拆会话、不交接。

---

## 类型 2：多 Agent 串行

**适合**：愿意拆会话分工，且能接受 merge、交接块与解锁顺序管理。

### 全栈依赖顺序

拆任务与合并 PR 时建议自上而下锁定接口：

```
packages/shared（Zod / 常量）
    ↓
packages/db（Prisma，若需持久化）
    ↓
apps/api（tRPC + 必要时 infra / 上传路由）
    ↓
apps/worker（若改队列载荷或异步任务逻辑）
    ↓
apps/web（页面与 tRPC 调用）
```

- **禁止**：前端已依赖 `product.foo`，但 API 尚未在 `appRouter` 暴露 `foo`。  
- **推荐**：先合并「契约 + 库表 + API」再开纯前端会话。若要缩短墙钟时间，在契约与 db 定稿后可改用 [类型 3](#类型-3多-agent-并行)（前端 mock），而不是在未合并 API 时硬写真实调用。

### 多会话时的推荐拆法（三层）

把活拆到多个会话时，推荐三段边界（也可用单仓库多条对话，不必强行 worktree）：

| 阶段 | 范围 | 说明 |
|------|------|------|
| **①** | shared + db | 契约与持久化模型先定稿 |
| **②** | api + worker | 队列与任务结构变更须 **入队与消费一起考虑** |
| **③** | web | 依赖 ①② 已合并后再接真 tRPC（mock 易漂移） |

Worker 与 API **共用**队列名、schema、Prisma 模型；改任务结构时 **②** 必须同时考虑 api 入队与 worker 消费。

### 操作流程：子任务 A → B → C（单仓库、多对话）

每个子任务结束时，要求 Agent 输出 **[附录 A · 交接块](#附录-a交接块模板)**，你把交接块粘给下一阶段开场白。

复制以下内容到**对应新会话的第一条消息**（按需替换尖括号）。

#### 子任务 A：契约与数据模型

```text
你是实现子任务 A 的 Agent。仓库：spoken-english-recognition。
请先阅读根目录 AGENTS.md 与 REQUIREMENTS_TEMPLATE.md 中本次需求相关段落。

范围：仅 packages/shared 与 packages/db（Prisma）。
禁止：改 apps/web、apps/api 业务 router（除非仅加与 schema 同步的极小常量）。

需求摘要：<粘贴需求模板第 3～5 节或链接到分支内文档>
验收：<粘贴验收列表>

完成后请输出「交接块」（格式见 MULTI_AGENT_WORKFLOW.md 附录 A）。
```

#### 子任务 B：API 与 Worker

```text
你是实现子任务 B 的 Agent。仓库：spoken-english-recognition。
请先阅读 AGENTS.md；若子任务 A 已合并，请先 pull 最新 main/特性分支。

范围：apps/api（含 tRPC、infra、必要路由）、apps/worker。
依赖：shared/db 已定稿；不得重新定义与 shared 重复的 Zod。

需求摘要：<...>
子任务 A 交接摘要：<粘贴交接块>

完成后请输出「交接块」。
```

#### 子任务 C：前端

```text
你是实现子任务 C 的 Agent。仓库：spoken-english-recognition。
请先阅读 AGENTS.md 与 .cursor/rules/frontend.mdc。

范围：仅 apps/web。
依赖：tRPC 路由与 shared schema 已在主分支可用；禁止裸 fetch 调业务 tRPC。

需求摘要：<...>
子任务 B 交接摘要：<粘贴交接块>

完成后对照 REQUIREMENTS_TEMPLATE 验收节自测说明。
```

### 可选：git worktree 多窗口串行

当你希望**不同 Cursor 窗口**分别绑定 api / web worktree、减少抢同一工作区文件时，用本节。节奏是 **主窗口 → 后端窗口 → 前端窗口** 依次解锁（与 [类型 3](#类型-3多-agent-并行) 里「前后端同时解锁」不同）。

#### 你要做的事（Overseer 清单）

```
1. 填写下文「窗口分工登记表」
2. 主窗口：实现 shared + db → 索要交接块
3. 解锁后端窗口：粘贴后端开场白 + 交接块 → 等待完成 → 索要交接块
4. 解锁前端窗口：粘贴前端开场白 + 交接块 → 等待完成
5. 在主仓库执行「合并回收」命令 → pnpm typecheck → pnpm test → 合并到 main
```

#### 窗口分工登记表（串行解锁）

| 窗口 | Worktree 路径 | 分支名 | 负责范围 | 状态 |
|------|--------------|--------|----------|------|
| 主窗口 | `~/spoken-english-recognition` | `feature/<name>` | packages/shared、packages/db、统筹 | 🔴 进行中 |
| 后端窗口 | `~/ser-<name>-api` | `feature/<name>-api` | apps/api、apps/worker | ⏳ 等待主窗口完成 |
| 前端窗口 | `~/ser-<name>-web` | `feature/<name>-web` | apps/web | ⏳ 等待后端窗口完成 |

状态说明：🔴 进行中 / ⏳ 等待解锁 / ✅ 已完成待合并 / 🔀 已合并

#### Worktree：创建、使用、合并回收

**创建（在主仓库目录执行）**

```bash
git worktree add ~/ser-<name>-api -b feature/<name>-api
git worktree add ~/ser-<name>-web -b feature/<name>-web
git worktree list
```

**使用**：进入各 worktree 目录；若缺依赖则 `pnpm install`。

**合并回收（功能收尾时在主仓库执行）**

```bash
git merge feature/<name>-api
pnpm typecheck
git merge feature/<name>-web
pnpm typecheck
git worktree remove ~/ser-<name>-api
git worktree remove ~/ser-<name>-web
git branch -d feature/<name>-api
git branch -d feature/<name>-web
```

#### 在 Cursor 里打开 Worktree

1. 主窗口：当前仓库窗口即可  
2. 后端：`File → New Window` → `Open Folder` → `~/ser-<name>-api`  
3. 前端：`File → New Window` → `Open Folder` → `~/ser-<name>-web`  

`.cursor/rules/` 在各 worktree 中照常生效。

#### 各窗口开场白（worktree 串行版）

粘贴到**对应新窗口第一条对话**。

**主窗口（契约 + 统筹）**

```text
你是本次功能的契约 Agent，在主仓库中工作。
工作目录：~/spoken-english-recognition
负责分支：feature/<name>
工作范围：packages/shared、packages/db（Prisma）
禁止修改：apps/web、apps/api、apps/worker

请先阅读 AGENTS.md，然后按需求实现 shared schema 和 db migration。
完成后输出「交接块」（格式见 MULTI_AGENT_WORKFLOW.md 附录 A），
并告知我可以解锁后端窗口。

需求摘要：<粘贴需求>
验收条件：<粘贴验收列表>
```

**后端窗口（API + Worker）**

```text
你是本次功能的后端 Agent，在独立 worktree 中工作。
工作目录：~/ser-<name>-api（git worktree，对应分支 feature/<name>-api）
主仓库位于：~/spoken-english-recognition
负责范围：apps/api、apps/worker
禁止修改：apps/web、packages/shared、packages/db

请先阅读 AGENTS.md 和 .cursor/rules/backend.mdc。
shared schema 和 db migration 已在主仓库分支完成，
你可以直接 import @repo/shared 和 @repo/db 使用最新类型。

需求摘要：<粘贴需求>
主窗口交接块：<粘贴交接块>
完成后请输出「交接块」。
```

**前端窗口（Web）**

```text
你是本次功能的前端 Agent，在独立 worktree 中工作。
工作目录：~/ser-<name>-web（git worktree，对应分支 feature/<name>-web）
主仓库位于：~/spoken-english-recognition
负责范围：apps/web
禁止修改：apps/api、apps/worker、packages/*

请先阅读 AGENTS.md 和 .cursor/rules/frontend.mdc。
tRPC 路由与 shared schema 已在后端分支完成，可直接调用。
禁止裸 fetch 调 tRPC；只通过 @/lib/trpc 的 helper 调用。

需求摘要：<粘贴需求>
后端窗口交接块：<粘贴交接块>
完成后对照验收条件自测。
```

#### 冲突高发区（worktree 串行）

| 高风险文件 | 预防措施 |
|-----------|---------|
| `packages/shared/schemas/*` | **仅主窗口可写**，其余窗口只读 |
| `apps/api/src/routers/index.ts`（appRouter） | 后端窗口只新增 router 文件；注册可由主窗口合并 |
| `packages/db/prisma/schema.prisma` | **仅主窗口可写** |
| `pnpm-lock.yaml` | worktree 内尽量少 `pnpm add`；合并后以主仓库为准重跑 `pnpm install` |

---

## 类型 3：多 Agent 并行

**适合**：shared/db 已能先定稿，且希望用并行换更短墙钟时间。

**与旧「手写 mock」方案的区别**：阶段 1 同时在 `apps/api` 定义 **tRPC stub 路由**（有签名、无真实实现），前端在阶段 2 使用**真实 tRPC 调用 + MSW 网络拦截**，彻底避免手写形状各异的 mock 常量和 TODO 注释，阶段 3 只需删除 MSW handler。

### 三段式节奏

```
阶段 1（串行）   packages/shared + packages/db
                + apps/api（仅 stub 路由签名，throw NOT_IMPLEMENTED）
                        ↓
              ┌─────────────────────────────────────┐
              │  🔐 冻结检查点（编排者决策，见下文）  │
              └─────────────────────────────────────┘
                        ↓ 冻结通过
阶段 2（并行）   apps/api + apps/worker（填充真实实现）
                      ‖
                apps/web（真实 tRPC 类型 + MSW 拦截）
                        ↓ 双方完成，输出各自交接块
阶段 3（串行）   合并后端 → 前端删除 MSW handler → 合并前端 → typecheck
```

与 [类型 2](#类型-2多-agent-串行) 相比，墙钟时间更短；阶段 3 仅需删除 MSW handler，无须逐一替换 TODO。

---

### 🔐 冻结检查点（编排者操作）

当主窗口 Agent 输出「交接块」并告知可解锁后，**你（编排者）需要亲自通过以下 checklist**，再决定是否冻结：

**逐项确认（全部 ✅ 才可冻结）**

```
[ ] 所有本次功能涉及的 Zod schema 字段名、类型、可选性已确定
[ ] API 与 Worker 不会再倒逼新增 shared 字段（枚举值、嵌套结构等）
[ ] 前端展示所需的数据结构在 schema 中已完整覆盖
[ ] db migration 已执行（pnpm db:push 或 migrate），无 pending 变更
[ ] apps/api 中 tRPC stub 路由已定义（procedure 有 input/output 签名，body throw NOT_IMPLEMENTED）
[ ] pnpm typecheck 在主仓库当前分支通过（AppRouter 类型包含完整路由签名）
```

**决策分支**

```
全部 ✅ ──→  【冻结】在交接块末尾写上「schema 已冻结，日期：YYYY-MM-DD」
                      同时解锁后端窗口与前端窗口（阶段 2 开始）

有 ❌   ──→  【不冻结】继续在主窗口修改 shared/db
                      重新向主窗口 Agent 发送：「请补充/修正以下问题后再输出交接块：<说明>」
                      等下一轮交接块再过一遍 checklist
```

> **提示**：冻结后若发现必须改 schema，代价最高——两个并行窗口的工作可能部分作废。宁可多花 10 分钟在检查点上，也不要带着「差不多」的 schema 进入阶段 2。

---

### 窗口分工登记表（并行版）

阶段 2 **同时解锁**后端与前端窗口（前提：冻结检查点已通过）。

| 窗口 | Worktree 路径 | 分支名 | 负责范围 | 解锁条件 |
|------|--------------|--------|----------|----------|
| 主窗口 | `~/spoken-english-recognition` | `feature/<name>` | packages/shared、packages/db、apps/api（stub 路由） | — |
| 后端窗口 | `~/ser-<name>-api` | `feature/<name>-api` | apps/api（填充真实实现）、apps/worker | schema + stub 冻结 |
| 前端窗口 | `~/ser-<name>-web` | `feature/<name>-web` | apps/web（真实 tRPC 类型 + MSW） | schema + stub 冻结 |

> **关键约束**：进入阶段 2 后 **shared schema 与 stub 路由签名禁止再改**，否则双窗口齐漂移。

### 前端开发约定：真实 tRPC 类型 + MSW 拦截

阶段 1 定稿 stub 路由后，`@repo/trpc` 的 `AppRouter` 类型已包含完整路由签名。前端 Agent **直接写真实 tRPC 调用**，运行时由 **MSW** 在网络层拦截并返回假数据：

**组件内（无 TODO，无 mock 常量）：**

```ts
// 与接真实后端完全一样的写法
const { data } = trpc.product.get.useQuery({ id });
```

**MSW handler（集中在 `apps/web/src/mocks/handlers/` 下）：**

```ts
import { createTRPCMsw } from 'msw-trpc';
import type { AppRouter } from '@repo/trpc';

const trpcMsw = createTRPCMsw<AppRouter>();

export const productHandlers = [
  trpcMsw.product.get.query(({ id }) => ({
    id,
    name: '（mock）示例商品',
    price: 19900,
    // ...
  })),
];
```

**督促要点**：
- MSW handler 返回值**必须满足 `AppRouter` 推导出的返回类型**，否则 tsc 报错。
- Handler 文件统一放 `apps/web/src/mocks/handlers/`，便于阶段 3 批量删除。
- 不得在组件文件里残留 `// TODO` 或手写 mock 常量。

### 开场白模板（并行版）

#### 主窗口（契约 + stub 路由）

```text
你是本次功能的契约 Agent，在主仓库中工作。
工作目录：~/spoken-english-recognition
工作范围：packages/shared、packages/db（Prisma）、apps/api（仅 stub 路由）
禁止修改：apps/web、apps/worker

请先阅读 AGENTS.md。

任务分两步：
1. 实现 packages/shared Zod schema 与 packages/db migration。
2. 在 apps/api/src/modules/<name>/<name>.router.ts 中定义 tRPC stub 路由：
   - procedure 要有完整的 .input() / .output() 签名（从 @repo/shared 引用）
   - body 统一 throw new TRPCError({ code: 'NOT_IMPLEMENTED' })
   - 在 appRouter 中注册该 router

完成后确认 pnpm typecheck 通过，输出「交接块」（格式见 MULTI_AGENT_WORKFLOW.md 附录 A），
并告知我可以进行冻结检查点评估。

需求摘要：<粘贴需求>
验收条件：<粘贴验收列表>
```

#### 后端窗口（填充真实实现，与前端并行启动）

```text
你是本次功能的后端 Agent，在独立 worktree 中工作。
工作目录：~/ser-<name>-api（git worktree，对应分支 feature/<name>-api）
负责范围：apps/api（填充 stub 路由的真实实现）、apps/worker
禁止修改：apps/web、packages/shared、packages/db

请先阅读 AGENTS.md 和 .cursor/rules/backend.mdc。
shared schema、db migration 以及 tRPC stub 路由签名已在主仓库分支冻结，
禁止修改任何路由的 .input() / .output() 签名，只填充 procedure body。

需求摘要：<粘贴需求>
主窗口交接块（含 stub 路由清单）：<粘贴交接块>
完成后请输出「交接块」。
```

#### 前端窗口（并行启动，真实 tRPC 类型 + MSW）

```text
你是本次功能的前端 Agent，在独立 worktree 中工作。
工作目录：~/ser-<name>-web（git worktree，对应分支 feature/<name>-web）
负责范围：apps/web
禁止修改：apps/api、apps/worker、packages/*

请先阅读 AGENTS.md 和 .cursor/rules/frontend.mdc。

当前处于「并行阶段」：后端正在独立 worktree 中实现，但 tRPC stub 路由签名已冻结。
开发规则：
1. 组件中使用真实 tRPC 调用（如 `trpc.product.get.useQuery(...)`），不写 TODO 占位。
2. 在 apps/web/src/mocks/handlers/ 下为每个调用创建 MSW handler，
   handler 返回值类型必须满足 AppRouter 推导的类型（tsc 会即时报错）。
3. 组件、状态、交互、样式完整实现。

需求摘要：<粘贴需求>
主窗口交接块（含 stub 路由签名清单）：<粘贴交接块>
完成后请输出「交接块」，列出所有 MSW handler 的文件路径。
```

### 阶段 3：合并与 MSW 清理

Worktree 的创建、打开、`pnpm install`、路径约定与 [类型 2 · 可选 worktree](#可选git-worktree-多窗口串行) 相同；差别是阶段 2 **同时解锁**后端与前端。收尾时按以下顺序：

```bash
# 1. 合并后端（stub 被真实实现覆盖）
git merge feature/<name>-api
pnpm typecheck          # 路由签名未变，应直接通过

# 2. 通知前端会话删除 MSW handler
# 向前端 Agent 发送：「后端已合并，请删除 apps/web/src/mocks/handlers/ 下
#   本次功能的所有 handler，确认 pnpm typecheck 通过后输出改动摘要。」

# 3. 合并前端
git merge feature/<name>-web
pnpm typecheck          # 前端已使用真实 tRPC 调用，签名匹配，应直接通过

# 4. 全量验证
pnpm test
git worktree remove ~/ser-<name>-api
git worktree remove ~/ser-<name>-web
git branch -d feature/<name>-api
git branch -d feature/<name>-web
```

### 风险与预防（并行特有）

| 风险 | 预防措施 |
|------|---------|
| 并行阶段改动 shared schema | 冻结后不再接受改动；若必须改，需同步更新 stub 签名后重来并行流程 |
| 后端填充实现时擅自改 stub 签名 | 后端开场白明确禁止修改 `.input()/.output()`；typecheck 冻结前已通过可作对比基准 |
| MSW handler 返回值与真实类型不符 | handler 返回值必须满足 `AppRouter` 推导类型，tsc 即时报错 |
| 前端调用了 stub 未定义的路由 | 不存在于 AppRouter 的路由 tsc 即时报错，无法编译通过 |
| `pnpm-lock.yaml` 冲突（msw-trpc 等新依赖） | 在主仓库安装好 `msw`、`msw-trpc` 后再创建 worktree；worktree 内勿再 `pnpm add` |

---

## 附录 A：交接块模板

子任务或 worktree 每一棒结束时，复制以下骨架交给下一棒（或留作审计记录）：

```markdown
## 交接块 — <子任务名> — <日期>

### 分支与提交
- 分支：
- 主要提交 / PR：

### 已改动路径（摘要）
- 

### 下一子任务依赖
- 必须使用的类型/路由：
- 环境 / 迁移：是否已执行 `pnpm db:push` 或 migrate（是/否）

### 风险与待办
- 
```

---

## 附录 B：Git、合并顺序与冲突控制

- **特性分支**：`feature/<简短需求名>`；多会话并行时优先 **不同子目录**，或使用 **git worktree**，最终合并进同一特性分支。  
- **合并顺序**：  
  - **类型 1 / 类型 2**：自上而下合并，每步 **`pnpm typecheck`**（依赖链见 [类型 2 · 全栈依赖顺序](#全栈依赖顺序)）。  
  - **类型 3**：shared 冻结后按 [阶段 3](#阶段-3合并与-mock-替换) 合并。  
- **冲突高发区**：`packages/shared`、`appRouter`、`schema.prisma`——尽量由**同一会话**串行修改，或书面约定「写锁」归属。

---

**相关**：仓库约定与实现细节始终以根目录 **`AGENTS.md`** 为准；产品侧需求闭环见 **`REQUIREMENTS_TEMPLATE.md`**。`.cursor/rules/worktree.mdc` 中「交接块」亦指向本指南 **附录 A**。

---

## 附录 C：多 Agent 完成后的阶段四衔接

所有子任务合并完成后，进入 `AI_WORKFLOW.md` 阶段四（集成测试）。编排者执行：

### 合并顺序（类型 2 / 类型 3）

```bash
# 类型 2 串行合并
git merge feature/<name>-api
pnpm typecheck
git merge feature/<name>-web
pnpm typecheck

# 类型 3 并行合并（后端先，前端删 MSW 后）
git merge feature/<name>-api
pnpm typecheck
# 通知前端 Agent 删除 MSW handler
git merge feature/<name>-web
pnpm typecheck
```

### 阶段四集成测试命令

```bash
# Step 1：逻辑回归（最快，先跑）
pnpm test --run

# Step 2：E2E + 视觉回归（并行跑）
pnpm playwright test --workers=4

# Step 3：性能检查
pnpm playwright test e2e/performance
```

### 阶段四双循环

- **内层**：AI 分析失败原因，能自修复的自动修复后重跑
- **外层**：子任务设计冲突 / 视觉变更是否预期内 / 性能优化方案 → 你决策
- **修复原则**：阶段四发现的问题，回对应子任务的黄金循环修复，不在合并分支上直接改

### Worktree 回收（阶段四通过后）

```bash
git worktree remove ~/ser-<name>-api
git worktree remove ~/ser-<name>-web
git branch -d feature/<name>-api
git branch -d feature/<name>-web
```
