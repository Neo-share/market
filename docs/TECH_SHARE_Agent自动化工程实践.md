# ALL in AI，Harness 工程全栈探索
## —— 以本 Monorepo 为例

> **受众**：对 AI 工程化、LLM Agent 落地感兴趣的全栈 / 后端 / 前端同学  
> **核心命题**：如何让 AI Agent 在 Monorepo 中稳定、可审计地改代码——而不只是"AI 写了一段代码"
> **架构设计**：如何让 AI Agent 在 Monorepo 中稳定、可审计地改代码——而不只是"AI 写了一段代码"
---

## 1. 背景：这是一个什么系统？

**本仓库**（`spoken-english-recognition`）是一个全栈 **学习/商品平台**，当前核心链路是：

> 用户注册登录 → 浏览商品 → 下单 → 查看订单；管理端维护 RBAC 与系统配置

```mermaid
flowchart LR
  U["用户浏览器"] --> WEB["Web / Admin"]
  WEB --> API["API tRPC"]
  API --> DB["PostgreSQL"]
```

**Monorepo 分层结构**（pnpm workspaces + Turborepo）：

```text
spoken-english-recognition/
├── apps/
│   ├── web/      用户端 Next.js
│   ├── admin/    管理端 Next.js
│   ├── api/      Fastify + tRPC
│   └── worker/   占位进程（可扩展异步任务）
├── packages/
│   ├── shared/   跨端 Zod Schema（单一事实源）
│   └── db/       Prisma 单例
├── agents/       Agent 执行规范与机读任务入口
└── ops/          自动化脚本
```

这个项目从第一行代码起就把 **AI Agent 当成主要开发者**——本文讲的正是为此专门设计的一套工程化机制。

---

## 2. 问题：AI 编码，难在哪里？

### 2.1 表象痛点

当我们把 LLM Agent（Cursor、Claude、Copilot）接入日常开发，很快就会遇到这五类问题：

| 痛点 | 表现 |
|------|------|
| **改动越界** | Agent 修改了不该碰的模块，破坏其他人的工作 |
| **"完成"不可信** | AI 说完成了，但代码跑不起来、类型报错 |
| **无法回滚** | 出错后不知道从哪里开始撤销 |
| **跨模块污染** | 单个 Agent 同时改前端、后端、共享包，边界模糊 |
| **CI/本地结论不一致** | 本地说通过，CI 报红 |

这些症状背后，有更深层的原因。

### 2.2 根本原因：AI 的认知弱点

LLM 和人类开发者的认知模式截然不同：

```mermaid
flowchart TB
  subgraph ai_pain["AI 天然存在的认知局限"]
    P1["🔍 上下文窗口有限\n无法一次性读完整个 Monorepo"]
    P2["💥 无法感知副作用\n改了字段 A，不知道模块 B 会跟着坏"]
    P3["🎭 无法判断"完成"\n主观认为正确 ≠ 实际可运行"]
    P4["⚡ 并发改动冲突\n多个 Agent 同时写同一文件"]
    P5["🧠 无跨会话记忆\n出错后想回退，但不记得改了什么"]
  end
```

认识到这五条弱点，就能理解后面每一个架构决策的出发点。

---

## 3. 思路：三层控制架构

针对上述问题，我们在业务代码之外加了一层"执行控制层"，由三个子层组成：

```mermaid
flowchart TB
  subgraph layer1["① 任务定义层 — 解决「不知道改哪里、怎么判完成」"]
    T1["agents/agent-orchestration.tasks.yaml\n机读入口"]
    T2["agents/tasks/*.tasks.yaml\n子域任务（inputs / outputs / verify / rollback）"]
    T1 --> T2
  end

  subgraph layer2["② 范围策略层 — 解决「越界改动、跨模块污染」"]
    S1["ops/agent-scope-check.mjs\n改动路径校验"]
    S2["ops/agent-ci-scope.mjs\nCI 域自动判定"]
    S1 -.-> S2
  end

  subgraph layer3["③ 质量门禁层 — 解决「"完成"不可信、本地 CI 不一致」"]
    G1["pnpm agent:gate\ntypecheck + lint + test:run"]
    G2["pnpm gate:pr  含 E2E @critical"]
    G3["pnpm gate:release  发布前全量"]
    G1 --> G2 --> G3
  end

  layer1 --> layer2 --> layer3

  style layer1 fill:#1d4ed8,color:#ffffff,stroke:#1d4ed8
  style layer2 fill:#15803d,color:#ffffff,stroke:#15803d
  style layer3 fill:#b45309,color:#ffffff,stroke:#b45309
```

接下来逐层拆解每一层是怎么做的。

---

## 4. 基础设施：全栈类型安全

在介绍三层控制之前，先说一个贯穿整个架构的基础设计——**Schema 单一事实源**，它是所有层都依赖的地基。

```mermaid
flowchart TB
  SHARED["packages/shared/schemas/product.ts\nZod Schema（唯一定义）"]

  SHARED --> API_INPUT["apps/api\ntRPC input 类型推导"]
  SHARED --> WEB_FORM["apps/web\n表单校验 + 类型引用"]
  SHARED --> WORKER_PAYLOAD["apps/worker\nBullMQ Job payload 类型"]
  SHARED --> PRISMA_HELPER["packages/db\nPrisma JSON 字段解析辅助"]

  style SHARED fill:#1d4ed8,color:#ffffff,stroke:#1d4ed8,stroke-width:2px
```

**为什么这对 AI 很重要**：AI 改字段时最容易出现"前端改了、后端忘了同步"的问题。有了单一事实源，AI 只需改 `packages/shared`，TypeScript 严格模式会把所有下游不兼容的用法**立即报成类型错误**，在 `pnpm typecheck` 阶段就暴露，不需要靠 AI "记住"要改哪些地方。

```text
Agent 改字段的固定顺序：
  packages/shared → apps/api → apps/web

scope 校验会拦截顺序错误（先改 web 再补 shared）
```

---

## 5. 第一层：任务定义（机读 YAML）

### 5.1 问题：文字文档对 AI 不够"精确"

传统做法是把任务写在 Markdown 里，Agent 读文字执行。  
问题在于：**文字模糊，AI 对"完成"的判断是主观的**，无法强制验证。

同时 AI 的上下文窗口有限，读完整仓库文档代价很高。

### 5.2 解法：每个任务都有可执行的 verify 和 rollback

```yaml
# agents/agent-orchestration.tasks.yaml（入口）
task_catalog:
  - agents/tasks/web.tasks.yaml
  - agents/tasks/api.tasks.yaml
  - agents/tasks/worker.tasks.yaml
  - agents/tasks/shared.tasks.yaml

execution_policy:
  scope_workflow: "pnpm agent:scope:auto → pnpm agent:scope:<scope>"
  quality_gate: "pnpm agent:gate"
  s4_mechanical_loop: "pnpm agent:s4:mechanical-loop"

tasks:
  - id: task-003-gate-command
    title: 增加最小门禁命令
    owner_scope: all          # ← 允许修改范围
    inputs:
      - package.json
    outputs:
      - package.json
    verify:                   # ← 执行完的验证命令（可执行！）
      - "pnpm agent:scope:all"
      - "pnpm agent:gate"
    rollback:                 # ← 失败时的回滚命令
      - "git checkout -- package.json"
```

**关键设计点**：

```mermaid
flowchart LR
  T["task YAML"]

  T --> I["inputs\n依赖哪些文件"]
  T --> O["outputs\n产出哪些文件"]
  T --> S["owner_scope\n允许修改哪些目录"]
  T --> V{{"verify\n如何验证完成（命令）"}}
  T --> R[/"rollback\n失败如何撤销（命令）"/]

  style T fill:#1e40af,color:#ffffff,stroke:#1e40af
  style I fill:#e0f2fe,color:#0c4a6e,stroke:#0369a1,stroke-width:2px
  style O fill:#e0f2fe,color:#0c4a6e,stroke:#0369a1,stroke-width:2px
  style S fill:#e0f2fe,color:#0c4a6e,stroke:#0369a1,stroke-width:2px
  style V fill:#14532d,color:#ffffff,stroke:#15803d,stroke-width:2px
  style R fill:#7f1d1d,color:#ffffff,stroke:#b91c1c,stroke-width:2px
```

YAML 把"该改哪里、改完验什么、失败怎么回退"全部结构化，AI 直接读字段执行，**不需要推理，也不需要记忆**。

---

## 6. 第二层：范围策略（Scope Policy）

### 6.1 问题：Agent 容易"手滑"改错地方

大型 Monorepo 中，一次功能改动通常只应触碰某个子域。但 AI 没有物理边界感，容易在执行过程中顺手改了不该改的文件。

### 6.2 解法：Scope 映射 + 路径校验脚本

每次 Agent 改完代码，都要经过路径级别的合规性检查：

```mermaid
flowchart TB
  subgraph scope_map["Scope → 允许修改的目录"]
    WEB["scope: web → apps/web/**"]
    API["scope: api → apps/api/**"]
    WORKER["scope: worker → apps/worker/**"]
    BACKEND["scope: backend → apps/api/** + apps/worker/**"]
    CONTRACT["scope: contract → packages/**"]
    ALL["scope: all → 全仓库"]
  end

  subgraph always_ok["始终允许修改（任何 scope）"]
    META["agents/ · docs/ · ops/\n.github/workflows/\nAGENTS.md · package.json"]
  end
```

**脚本核心逻辑**（`ops/agent-scope-check.mjs`）：

```javascript
// 1. 获取本次所有改动文件（git diff + 暂存区 + 未追踪文件）
function getChangedFiles(base, head) {
  const refFiles    = execSync(`git diff --name-only "${base}...${head}"`)
  const stagedFiles = execSync('git diff --name-only --cached')
  const untracked   = execSync('git ls-files --others --exclude-standard')
  return [...new Set([...refFiles, ...stagedFiles, ...untracked])]
}

// 2. 逐文件检查是否在允许路径内
function isAllowedFile(file, prefixes) {
  if (ALWAYS_ALLOWED_FILES.has(file)) return true
  if (ALWAYS_ALLOWED_PREFIX.some(p => file.startsWith(p))) return true
  return prefixes.some(p => file.startsWith(p))
}

// 3. 有违规文件 → exit(1)，CI / 本地均亮红灯
```

### 6.3 两步执行（改代码后必做）

```mermaid
sequenceDiagram
  participant Dev as Agent / 开发者
  participant Auto as pnpm agent:scope:auto
  participant Check as pnpm agent:scope:<scope>
  participant CI as GitHub Actions

  Dev->>Auto: 改完代码后执行
  Auto-->>Dev: {"scope":"web","reason":"单域改动"}
  Dev->>Check: pnpm agent:scope:web
  Check-->>Dev: ✅ 范围检查通过 (exit 0)

  Note over Dev,CI: 推 PR 后 CI 执行完全相同的步骤
  CI->>Auto: node ops/agent-ci-scope.mjs
  CI->>Check: pnpm agent:scope:web
  Check-->>CI: ✅ 与本地结论一致
```

> `scope:auto` 只**输出判定结论**（JSON），不做拦截；  
> `scope:<scope>` 才是真正执行边界校验、可能 exit(1) 的步骤。  
> 两步缺一不可，本地与 CI 行为完全对齐。

---

## 7. 第三层：质量门禁（Quality Gate）

### 7.1 问题：AI 说"完成"不算完成

AI 最常见的幻觉：改完代码后说"已实现，应该没问题"。  
人无法高效 review 每一行 AI 写的代码，也不应该靠人来替 AI 把关基础质量。

### 7.2 解法：把"完成"重新定义为客观的 exit code

```mermaid
flowchart LR
  subgraph subjective["❌ 主观判断（不可信）"]
    S1["AI 觉得逻辑对了"]
    S2["AI 看代码没报错"]
    S3["AI 解释了为什么正确"]
  end

  subgraph objective["✅ 客观标准（可验证）"]
    O1["pnpm typecheck\n0 个类型错误"]
    O2["pnpm lint\n0 个 lint 违规"]
    O3["pnpm test:run\n所有测试通过"]
    O4["pnpm gate:pr\nE2E @critical 通过"]
    O1 & O2 & O3 & O4 --> DONE["exit code = 0\n才允许宣称完成"]
  end
```

### 7.3 门禁层级

```mermaid
flowchart LR
  subgraph local["本地开发"]
    G1["pnpm agent:gate\ntypecheck + lint + test:run"]
    G_LOOP["pnpm agent:s4:mechanical-loop\nBiome 自动修 + gate 循环 3 轮"]
  end

  subgraph pr["PR 合并前"]
    G2["pnpm gate:pr\nG1 + @critical E2E"]
  end

  subgraph release["发布前"]
    G3["pnpm gate:release\nG2 + @full E2E"]
  end

  subgraph nightly["夜间巡检"]
    G4["pnpm gate:nightly\n全量回归"]
  end

  G1 --> G2 --> G3 --> G4
  G_LOOP -.-> G1
```

### 7.4 S4 机械修验闭环

Agent 不只是被动接受门禁结果，还有一套"自动修复 + 反复验证"的闭环：

```mermaid
flowchart TD
  START["S3 代码落盘"] --> I0["I.0 scope 校验\nagent:scope:auto → agent:scope:<scope>"]
  I0 --> LOOP["开始机械修验循环"]
  LOOP --> BIOME["pnpm check\nBiome 自动修复格式/lint"]
  BIOME --> GATE["pnpm agent:gate\ntypecheck + lint + test:run"]
  GATE --> PASS{"exit 0？"}
  PASS -->|✅ 通过| DONE["S4 通过 → 进入 S5 交付"]
  PASS -->|❌ 失败| ROUND{"已到第 3 轮？"}
  ROUND -->|否| COGNITIVE["Agent 读报错\n认知修复改代码"]
  COGNITIVE --> LOOP
  ROUND -->|是| STOP["停止循环\n输出根因与阻塞点\n等待人工决策"]
```

| 层级 | 承担者 | 能力 | 举例 |
|------|--------|------|------|
| **机械层** | `pnpm check` (Biome) | 自动修复格式/lint | 自动补分号、整理 import |
| **认知层** | AI Agent | 理解报错、修逻辑 | 修类型不匹配、修失败断言 |

> **硬约束**：机械修复**只在开发环境**执行，**禁止在 CI 中写回源码**。

---

## 8. 执行机制：S0–S5 状态机

有了三层控制架构，还需要一套状态机来约束 Agent 的**执行顺序**——防止 AI 跳过分析直接写代码，或改了代码不验证就宣称完成。

```mermaid
stateDiagram-v2
  direction LR
  [*] --> S0 : 收到需求
  S0 --> S1 : 上下文确认完成
  S1 --> S2 : Spec 确认
  S2 --> S3 : 任务计划确认
  S3 --> S4 : 实施完成
  S4 --> S5 : 门禁全绿
  S5 --> [*] : 交付

  S4 --> S3 : 门禁失败 → 修复
  S3 --> S2 : 设计推翻
  S2 --> S1 : 依赖冲突
```

| 阶段 | 名称 | 核心动作 | 完成判定 |
|------|------|----------|----------|
| **S0** | 上下文确认 | 读 AGENTS.md、确认分支、确认 worktree | 上下文包产出 |
| **S1** | 需求结构化 | 产出技术 Spec、列验收标准 | 用户确认 Spec |
| **S2** | 任务计划 | 读任务 YAML、拆子任务、定 verify 命令 | 用户确认计划 |
| **S3** | 实施 | 改代码、完成 I.0 范围校验 | 代码落盘 |
| **S4** | 验证门禁 | `pnpm agent:s4:mechanical-loop` → 修 → 循环 | `pnpm agent:gate` 至少一次 0 退出码 |
| **S5** | 交付报告 | 输出摘要、证据、风险提示 | 用户明确通过 |

**核心硬规则**：

```mermaid
flowchart LR
  subgraph forbidden["❌ 任何情况下禁止"]
    F1["未通过 S4 说'完成'"]
    F2["测试失败说'基本通过'"]
    F3["未确认 Spec 直接写代码"]
    F4["CI 中自动提交修复代码"]
  end
```

---

## 9. 扩展：Multi-Agent 并行协作（Git Worktree）

### 9.1 为什么需要多 Agent？

大需求往往跨 `api` + `web` + `packages/shared` 三个域。若单 Agent 串行：

- 等待时间长
- 越界风险大
- 上下文窗口被不相关代码消耗

**解法**：用 `git worktree` 开多个目录，每个 Agent 只看自己的范围，并行推进。

### 9.2 三窗口分工模型

```mermaid
flowchart TB
  subgraph main["主窗口（主仓库路径）\n契约 Agent"]
    SHARED["packages/**\n定义 Zod Schema / 类型 / 常量"]
  end

  subgraph api_worktree["~/ser-feature-api\n后端 Agent"]
    API["apps/api/**\n实现 tRPC Procedure + Service"]
    WORKER["apps/worker/**\n实现异步任务消费"]
  end

  subgraph web_worktree["~/ser-feature-web\n前端 Agent"]
    WEB["apps/web/**\n实现页面 + tRPC Client 调用"]
  end

  SHARED -->|共享类型| API
  SHARED -->|共享类型| WEB

  style main fill:#1d4ed8,color:#ffffff,stroke:#1d4ed8
  style api_worktree fill:#15803d,color:#ffffff,stroke:#15803d
  style web_worktree fill:#92400e,color:#ffffff,stroke:#92400e
```

**Cursor rules 自动锁定范围**（`.cursor/rules/worktree.mdc`）：

```mermaid
flowchart LR
  subgraph rule_table["路径识别 → 自动锁定"]
    direction TB
    R1["路径含 -api → 后端 Agent → 只改 apps/api/** + apps/worker/**"]
    R2["路径含 -web → 前端 Agent → 只改 apps/web/**"]
    R3["主仓库路径 → 契约 Agent → 只改 packages/**"]
  end
```

当 Agent 收到越界指令时，**必须拒绝并提示**：

```text
当前 worktree 范围限制，此文件应由 [主窗口] 负责
```

### 9.3 并行协作时序

```mermaid
sequenceDiagram
  participant P as Overseer（用户）
  participant M as 主窗口（契约）
  participant A as api 窗口（后端）
  participant W as web 窗口（前端）

  P->>M: 定义新功能的 Zod Schema
  M-->>P: shared 修改完成，输出交接块

  par 并行开发
    P->>A: 解锁后端窗口，实现 tRPC + Worker
    P->>W: 解锁前端窗口，实现 UI + 数据获取
  end

  A-->>P: api 实现完成，pnpm gate ✅
  W-->>P: web 实现完成，pnpm gate ✅

  P->>P: 合并所有 worktree 到 main branch
  P->>P: pnpm gate:pr（完整 PR 门禁）
```

---

## 10. 自动化：CI 集成

本地机制需要同步到 CI，才能防止"本地跑通、PR 合并后才发现问题"。

### 10.1 `agent-ready-gate.yml` 工作流

每个 PR 都会触发以下检查序列：

```mermaid
flowchart TD
  PR["PR 打开 / 推送"] --> CHECKOUT["Checkout 代码\nfetch-depth: 0"]
  CHECKOUT --> INSTALL["pnpm install --frozen-lockfile"]
  INSTALL --> ENV["准备 CI 环境\n.env.example + postgres"]
  ENV --> DETECT["Detect scope\nnode ops/agent-ci-scope.mjs\n输出 scope + reason"]
  DETECT --> SCOPE_CHECK["Run scope check\npnpm agent:scope:<scope>"]
  SCOPE_CHECK --> GATE["pnpm gate:pr\ntypecheck + lint + unit + @critical E2E"]
  GATE --> DONE["✅ 合并准入"]

  SCOPE_CHECK -->|违规文件| FAIL_SCOPE["❌ 越界失败\n列出违规文件"]
  GATE -->|失败| FAIL_GATE["❌ 门禁失败\n上传 playwright-report"]
```

### 10.2 scope 自动判定逻辑

```mermaid
flowchart TD
  FILES["获取 PR 改动文件列表\ngit diff base...head"] --> FILTER["过滤 always-allowed 文件\nagents/ docs/ ops/ AGENTS.md ..."]
  FILTER --> CLASSIFY["按目录前缀分类\nweb / api / worker / contract"]
  CLASSIFY --> JUDGE{"改动域数量"}
  JUDGE -->|0 个业务域| RESULT_META["scope: all\n仅元信息改动"]
  JUDGE -->|1 个域| RESULT_SINGLE["scope: 该域\n单域改动"]
  JUDGE -->|多个域| RESULT_CROSS["scope: all\n跨域改动"]
  JUDGE -->|含未知路径| RESULT_UNKNOWN["scope: all\n未归属目录，兜底"]
```

---

## 11. 实战：一个需求的完整执行流程

以「新增语音评分展示」为例，串联所有机制：

```mermaid
flowchart TD
  subgraph S0["S0 上下文确认"]
    C1["确认仓库路径与分支"]
    C2["读 AGENTS.md + ARCHITECTURE.md\n确认改动涉及 shared + api + web 三层"]
  end

  subgraph S1["S1 需求结构化"]
    SP["Spec 要点：\n① shared/schemas 加 scoreDisplay 字段\n② api 回传评分数据\n③ web 展示 accuracy/fluency UI\n④ 验收：前端可见评分数值"]
  end

  subgraph S2["S2 任务计划"]
    TP["读 agent-orchestration.tasks.yaml\n拆 3 个子任务：\nshared(contract) → api → web\n模式：主仓串行 + 两 worktree 并行"]
  end

  subgraph S3["S3 实施"]
    I1["主窗口：改 packages/shared/schemas/product.ts"]
    I2["api 窗口：改 apps/api 回传字段"]
    I3["web 窗口：改 apps/web 展示 UI"]
    SC["每步：pnpm agent:scope:auto\n→ pnpm agent:scope:<scope>"]
    I1 --> I2 & I3
    I2 & I3 --> SC
  end

  subgraph S4["S4 验证"]
    ML["pnpm agent:s4:mechanical-loop\nBiome 修 + gate 循环"]
    ML --> RESULT{"exit 0？"}
    RESULT -->|✅| PASS["三个域全部 gate 通过"]
    RESULT -->|❌| FIX["读报错 → 改代码 → 继续"]
    FIX --> ML
  end

  subgraph S5["S5 交付"]
    RPT["输出改动摘要、验证证据、影响文件\n发 PR → 触发 agent-ready-gate.yml"]
  end

  S0 --> S1 --> S2 --> S3 --> S4 --> S5
```

---

## 12. 回顾：这套架构如何针对性地解决 AI 的五大弱点？

把第 2 章的问题和前面的解法对照验证：

| AI 认知弱点 | 架构解法 | 核心机制 |
|------------|---------|---------|
| **上下文窗口有限** | 机读 YAML 把关键信息压缩成结构化索引 | `inputs / outputs / owner_scope` 字段直接可读 |
| **无法感知副作用** | Schema 单一事实源 + TypeScript Strict | 改一处，编译器全链路报错兜底 |
| **无法判断"完成"** | 质量门禁把主观变客观 | exit code 不可伪造 |
| **并发改动冲突** | Worktree 物理隔离 + Scope 拦截双重防线 | 物理文件系统隔离 + 路径校验 |
| **无跨会话记忆** | 每任务预声明 `rollback` 命令 | 一行 `git checkout` 无需回忆 |

### 12.1 一个反直觉的结论

> **对 AI 友好的架构，对人类也友好。**

上面每一条设计，对人类开发者同样有价值：
- Schema 单源让人类改字段不会遗漏
- 门禁让 Code Review 有客观基准
- Rollback 让人类也能快速回退
- Worktree 让多人并行工作减少冲突

AI 只是让这些**本来就应该做好的工程实践**变得更加不可或缺——因为 AI 没有容错余地，工程约束的缺失会被立刻放大。

---

## 13. 关键设计原则总结

```mermaid
flowchart TB
  ROOT["Agent 工程化原则"]

  ROOT --> P1["✅ 可执行"]
  ROOT --> P2["⏪ 可回滚"]
  ROOT --> P3["📋 可审计"]
  ROOT --> P4["🔒 有边界"]
  ROOT --> P5["🚦 CI 只验证不修复"]

  P1 --> P1A["任务有 verify 命令"]
  P1 --> P1B["verify = 客观退出码，非主观描述"]

  P2 --> P2A["每任务声明 rollback 命令"]
  P2 --> P2B["失败直接 git checkout 恢复"]

  P3 --> P3A["S5 交付报告含命令与输出证据"]
  P3 --> P3B["CI logs 保留 playwright-report"]

  P4 --> P4A["worktree 物理目录隔离"]
  P4 --> P4B["scope-check 路径逻辑隔离"]
  P4 --> P4C["两者叠加，双重防越界"]

  P5 --> P5A["Agent 在开发环境改代码"]
  P5 --> P5B["CI 跑门禁并上报结果"]
  P5 --> P5C["禁止 CI 自动提交修复"]

  style ROOT fill:#1e40af,color:#fff,stroke:#1e40af
  style P1 fill:#15803d,color:#ffffff,stroke:#15803d
  style P2 fill:#991b1b,color:#ffffff,stroke:#991b1b
  style P3 fill:#1d4ed8,color:#ffffff,stroke:#1d4ed8
  style P4 fill:#92400e,color:#ffffff,stroke:#92400e
  style P5 fill:#6b21a8,color:#ffffff,stroke:#6b21a8
```

| 原则 | 在本项目中的体现 |
|------|------------------|
| **"完成"可验证** | `verify` 命令列表，0 退出码才算完成 |
| **改动有边界** | `agent-scope-check.mjs` 拦截越界文件 |
| **失败可回滚** | `rollback` 命令，一行恢复 |
| **多 Agent 有隔离** | worktree 物理目录 + Cursor rules 锁定范围 |
| **CI 是只读门禁** | CI 只验证，不修改代码 |
| **门禁层次分明** | `agent:gate` < `gate:pr` < `gate:release` < `gate:nightly` |

---

## 14. 常用命令速查

```bash
# ===== S3 代码落盘后，必须两步 scope 校验 =====
pnpm agent:scope:auto          # 输出 JSON: { scope, reason }
pnpm agent:scope:<scope>       # 替换 <scope> 为上一步 JSON 中的值

# ===== S4 验证门禁 =====
pnpm agent:s4:mechanical-loop  # 机械修验：Biome + gate 循环 3 轮（开发环境）
pnpm agent:gate                # 最小门禁：typecheck + lint + test:run

# ===== PR / 发布 =====
pnpm gate:pr                   # PR 级：含 @critical E2E
pnpm gate:release              # 发布前：含 @full E2E
pnpm gate:nightly              # 夜间全量回归

# ===== E2E 前置（裸跑 playwright 前必须） =====
pnpm test:e2e:preflight --ensure-browsers
pnpm test:e2e                  # 已封装自检，推荐用这个
```

---

## 15. 延伸思考

```mermaid
flowchart LR
  subgraph now["现状（已具备）"]
    N1["S0–S5 状态机"]
    N2["scope-check 越界拦截"]
    N3["mechanical-loop 自修复"]
    N4["worktree 多 Agent 协作"]
    N5["CI agent-ready-gate"]
  end

  subgraph future["可扩展方向"]
    F1["多仓库跨 repo 协作\n（通过 shared package registry）"]
    F2["Agent 执行日志可视化\n（打通 S5 证据 + Sentry）"]
    F3["自动化测试覆盖率追踪\n（gate 失败时 AI 写测试补洞）"]
    F4["任务 YAML 生成器\n（从 PRD 自动产出 tasks.yaml）"]
  end

  now --> future
```

---

> **一句话总结**：本项目的 Agent 工程化不是「让 AI 写更多代码」，  
> 而是「让 AI 写的代码**可信、可控、可回滚**」——  
> 通过任务定义、范围校验、质量门禁三层机制，  
> 把 LLM Agent 变成工程意义上**可治理的团队成员**。

---

*文档版本：与仓库 `agents/workflow.md`、`ARCHITECTURE.md`（2026-05）对齐；如实现变更请以代码为准。*
