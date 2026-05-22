# 工作流使用者指南

> 状态：补充/归档文档。  
> Agent 执行请优先遵循 `AGENTS.md` 与 `agents/workflow.md`，本文仅提供历史模板与操作示例。

> 本文说明如何在 Cursor 中按照 `AI_WORKFLOW.md` 定义的工作流与 AI 协作。
> 这是一份**操作手册**，每一步都有具体的指令模板可以直接使用。

---

## 开始之前

每次开启新功能时，给 AI 发送以下开场白，让它读取项目规范：

```
请先阅读以下文件：
- AGENTS.md（项目约定）
- docs/visual-work-flow/AI_WORKFLOW.md（工作流规范）
- docs/WORKFLOW_GUIDE.md（操作手册，含 **TDD 与单测落点** 约定）

我们将按 AI_WORKFLOW.md 定义的工作流推进。
```

---

## 阶段一：描述需求，生成技术 Spec

### 你发送

```
【阶段一 · 需求】

功能：<用自然语言描述功能>

验收标准：
- <条件一>
- <条件二>
- <...>

请将以上需求结构化为技术 spec，
识别涉及的层（shared/db/api/worker/web）、风险点和边界情况。
```

### AI 返回

结构化的技术 spec，你确认后进入阶段二。

### 你确认

```
Spec 确认，进入阶段二。
```

---

## 阶段二：拆分任务，选择 Agent 模式

### 你发送

```
【阶段二 · 任务拆分】

请基于以上 spec，完成以下工作：
1. 识别子任务之间的集成点（接口契约、共享类型、数据流）
2. 拆分为集成任务 + 业务子任务，给出依赖关系图
3. 根据任务规模，推荐使用哪种 Agent 模式（类型1/2/3），说明理由

参考 docs/visual-work-flow/MULTI_AGENT_WORKFLOW.md 中的三种类型选型说明。
```

### AI 返回

任务清单 + 依赖关系图 + Agent 模式推荐。

### 你确认

```
任务清单确认。使用[类型X]模式。

[如选类型2或3，补充：]
请生成各子任务的开场白模板（参考 docs/visual-work-flow/MULTI_AGENT_WORKFLOW.md 对应类型的模板）。
```

---

## TDD 与单测落点（组织约定）

> **原则**：Spec 与任务清单（阶段二）确认后，进入实现（阶段三 / 黄金循环）时**坚持 TDD**——先把本任务涉及的**可自动化契约**写成单测，再写实现（严格 TDD：失败用例 → 实现至绿 → 重构）。  
> 与「复杂任务先只生成测试用例」不冲突：复杂路径强调**人审用例文案**；本条强调**用例必须进仓库、落在约定目录，且先于或与实现同 PR 可运行**。

### 代码放哪，测就放哪

| 被测代码 | 测试落点 | 说明 |
|---------|---------|------|
| `packages/shared` 内**可单测的纯函数**（无 React、无 `window`、无 IO），例如 `aggregatePhoneticsByWordIndexFromMarks`、若迁入 shared 的标记/音标纯逻辑（如 `addOrUpdatePhoneticsMark` 的核心归约） | **`@repo/shared`**：`packages/shared/src/**/*.test.ts`（Vitest，`environment: 'node'`） | 与域规则、Zod schema 衍生逻辑同包，便于 API / worker / web 共用同一套契约测试。 |
| **仅前端胶水**（Hooks、与路由/DOM/浏览器 API 耦合、页面编排） | **`apps/web`**：`apps/web/app/**/*.test.ts`（或 `src/**/*.test.ts`） | 已在 `apps/web/vitest.config.ts` 中通过 `include` 包含 `app/**` 与 `src/**`；默认 `jsdom`。 |

### 你发送（进入阶段三 / 黄金循环前，可附加）

```
【TDD】
本任务单测须先落地：shared 纯函数在 @repo/shared；仅 UI/胶水在 apps/web/app。
实现前请先提交/展示失败用例（红），再写实现（绿）。
```

### 自检命令

- 全仓：`pnpm test -- --run`（turbo 会跑各包 `test` 脚本，含 `@repo/shared` 与 `@app/web`）
- 单包：`pnpm --filter @repo/shared test`、`pnpm --filter @app/web test`

---

## 阶段三：黄金循环

### 简单任务 · Step 1 写意图（你发送）

```
【黄金循环 · 简单任务 · Step 1 意图】

任务：<任务名>
范围：<例如 apps/api/src/modules/product/>

【意图描述】
<自然语言 + 伪代码组合，例如：>

// 校验 productId 存在且 ACTIVE
// 计算 totalAmount = price * quantity
// 创建 order 记录（status: PENDING）
// return { orderId }

[前端任务附加：]
设计图：<Figma 链接>

【测试用例】
逻辑场景：
- 商品存在且 ACTIVE → 创建订单成功，返回 orderId
- 商品不存在 → 返回 NOT_FOUND
- 商品已下架（INACTIVE）→ 返回 BAD_REQUEST
- 未登录用户 → 返回 UNAUTHORIZED
- 数量非法（≤0）→ 输入校验失败

[前端任务附加视觉场景：]
视觉状态：
- 空状态（无商品）
- 加载中
- 商品列表/详情正常展示
- 下单成功（跳转订单页）
- 下单失败（错误提示）
- 移动端（375px）
- 桌面端（1440px）

请按以上意图生成实现，完成后进行内层循环（自我验证），全部通过后报告结果。
```

---

### 简单任务 · Step 3 内层循环结束后，查看报告

AI 会返回类似：

```
✅ 类型检查通过
✅ Lint 通过
✅ 测试（6/6 通过）：
  ✅ 商品 ACTIVE → 创建订单成功
  ✅ 商品不存在 → NOT_FOUND
  ✅ ...

📁 改动文件（共 3 个）：
  - apps/api/src/modules/order/order.service.ts (+62行)
  - ...
```

### 你审核（Step 4 外层循环）

审核通过：
```
测试场景覆盖完整，逻辑正确。[前端：截图符合设计图。] 通过，进入收尾。
```

发现问题：
```
有遗漏：Redis 推送失败的场景没有测到，请补充该测试用例并重新跑。
```

### Step 5 收尾

```
请完成收尾工作：
1. 检查并清理调试代码（console.log、临时 TODO）
2. 生成 commit message（格式：AI: #<ID> <消息>）

[前端任务附加：]
3. 视觉基线已确认，请将候选截图路径列出，我将提交为正式基线。
```

---

### 复杂任务 · Step 2 先生成测试用例（你发送）

```
【黄金循环 · 复杂任务 · Step 2 生成测试用例】

任务：<任务名>

【意图描述】
<同简单任务，但允许标注不确定项：>
// 这里不确定：失败后是否自动重试？请给出两种方案供我选择

请先只生成测试用例（不要生成实现代码），覆盖：
1. 所有逻辑分支和异常场景
2. [前端任务] 所有视觉状态
3. 列出意图中不确定的地方，等我决策后再继续
```

### 你 review 测试用例（Step 3）

```
测试用例 review：
- 场景覆盖完整，通过 ✅
- [或] 遗漏了 <xxx> 场景，请补充后重新生成

不确定项决策：
- 失败后不自动重试，直接返回错误

确认后请生成实现代码。
```

---

## 阶段四：集成测试

所有子任务完成后发送：

```
【阶段四 · 集成测试】

所有子任务已完成并合并，请执行集成测试：

1. 全量逻辑回归（`pnpm test -- --run`）
2. E2E + 视觉回归（pnpm playwright test --workers=4）
3. 性能检查（pnpm playwright test e2e/performance）

完成后报告结果，重点标注跨子任务的联调场景是否通过。
```

### 阶段四失败时

AI 报告失败后，你的决策：

```
[逻辑冲突]
SubTask B 和 SubTask C 接口字段不一致，以 SubTask B 的 taskId 为准，
请指导 SubTask C 回黄金循环修改前端调用。

[视觉报红]
这个视觉变更是预期内的（我主动修改了按钮样式），请更新对应基线截图。

[性能退化]
/upload 页面加载超阈值，请给出优化方案选项，我来选择。
```

---

## 多 Agent 模式的额外操作

### 类型2/3：启动新 Agent 时

将 `docs/visual-work-flow/MULTI_AGENT_WORKFLOW.md` 中对应类型的开场白模板复制到新会话，并附上上一棒的交接块：

```
[粘贴对应子任务开场白模板]

上一棒交接块：
[粘贴交接块内容]
```

### 类型3：冻结检查点

集成任务完成后，在解锁并行 Agent 之前，逐项过 checklist：

```
请帮我核查冻结检查点（docs/visual-work-flow/MULTI_AGENT_WORKFLOW.md 冻结检查点 checklist）：
1. 所有 Zod schema 字段已确定？
2. tRPC stub 路由已定义？
3. pnpm typecheck 通过？
...
```

全部 ✅ 后，同时发送开场白给后端窗口和前端窗口。

### 索要交接块

每个子任务完成后：

```
请按 docs/visual-work-flow/MULTI_AGENT_WORKFLOW.md 附录 A 的格式输出交接块。
```

---

## 快速参考：各步骤发送什么

| 步骤 | 你发送的关键词 | AI 做什么 |
|------|-------------|---------|
| 阶段一 | "请生成技术 spec" | 结构化需求 |
| 阶段二 | "请拆分任务，推荐 Agent 模式" | 任务清单 + 依赖图 |
| Step 1 | "意图 + 测试用例，请生成实现" | 实现 + 内层自验证 |
| Step 1（复杂） | "先生成测试用例，不要写实现" | 只输出测试用例 |
| Step 3 review | "测试用例通过，请生成实现" | 开始写实现 |
| Step 4 通过 | "通过，进入收尾" | 清理 + commit message |
| Step 4 不通过 | "遗漏了 xxx，请补充后重跑" | 修复 + 重新验证 |
| 阶段四 | "请执行集成测试" | 全量回归 + 报告 |
| 交接块 | "请输出交接块" | 按附录 A 格式输出 |

---

## 常见问题

**Q：AI 生成的代码我看不懂，需要自己去理解吗？**

不需要逐行理解。你只需要判断：测试场景是否覆盖你的意图，视觉效果是否符合设计稿。代码细节交给 AI 负责。

**Q：AI 修了好几次还是不对，怎么办？**

说明意图描述不够清楚。退回 Step 1，补充更具体的伪代码或边界说明，AI 重新跑。

**Q：我想改 AI 写的代码，可以吗？**

可以，但推荐的方式是告诉 AI 哪里不对，让 AI 改，而不是自己动手。原因是自己改后测试没有重跑，引入了未验证的变更。

**Q：任务很小，需要走完整的五步吗？**

不需要严格五步，意图简单时可以一句话搞定：
```
帮我在 product.router.ts 里加一个 getPublic 接口，
输入 productId，返回上架商品详情，
加对应的单元测试，完成后报告测试结果。
```

**Q：视觉基线怎么提交到仓库？**

AI 完成视觉测试后，截图会存在 `__screenshots__/` 目录。你确认截图符合设计稿后：
```bash
git add __screenshots__/
git commit -m "AI: #xxx 更新视觉基线 - <页面名>"
```

---

**相关文档**：
- `docs/visual-work-flow/AI_WORKFLOW.md`：工作流完整定义
- `docs/visual-work-flow/MULTI_AGENT_WORKFLOW.md`：多 Agent 协作操作手册
- `AGENTS.md`：项目约定（AI 必读）
