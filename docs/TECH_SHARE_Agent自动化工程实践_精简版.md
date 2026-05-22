# AI Agent 自动化工程实践（精简版）

> **受众**：对 AI 工程化、LLM Agent 落地感兴趣的全栈 / 后端 / 前端同学  
> **命题**：让 Agent 在 Monorepo 中**可信、可控、可回滚**地改代码  
> **完整版**：[TECH_SHARE_Agent自动化工程实践.md](./TECH_SHARE_Agent自动化工程实践.md)

---

## 1. 系统与背景

**本 Monorepo（学习/商品平台）**：用户端浏览商品下单 → API（tRPC）→ PostgreSQL；管理端 RBAC/系统配置。

**Monorepo 要点**：

| 目录 | 职责 |
|------|------|
| `apps/web` | 用户端 Next.js |
| `apps/admin` | 管理端 Next.js |
| `apps/api` | Fastify + tRPC |
| `apps/worker` | 占位进程（可扩展异步任务） |
| `packages/shared` | Zod Schema（**单一事实源**） |
| `agents/` | Agent 执行规范与机读任务 |
| `ops/` | scope 校验、门禁脚本 |

项目从设计上把 **AI Agent 当作主要开发者**，配套工程化机制约束其行为。

---

## 2. 核心痛点与根因

| 痛点 | 表现 |
|------|------|
| 改动越界 | 误改无关模块 |
| 「完成」不可信 | 类型/测试仍失败 |
| 无法回滚 | 不知改了什么 |
| 跨模块污染 | 单 Agent 同时改 web/api/shared |
| CI/本地不一致 | 本地绿、PR 红 |

**根因**：上下文有限、难感知副作用、主观判断「完成」、并发冲突、无跨会话记忆。

---

## 3. 三层控制架构

```mermaid
flowchart LR
  L1["① 任务定义\nYAML: inputs/outputs/verify/rollback"]
  L2["② 范围策略\nscope:auto → scope:<scope>"]
  L3["③ 质量门禁\nagent:gate → gate:pr → release"]
  L1 --> L2 --> L3
```

### 3.1 地基：Schema 单一事实源

- 所有请求/响应类型定义在 `packages/shared/schemas`
- Agent 改字段顺序：**shared → api → web**；TypeScript 严格模式兜底不同步
- `scope` 校验会拦截顺序错误

### 3.2 任务定义（机读 YAML）

- 入口：`agents/agent-orchestration.tasks.yaml` → `agents/tasks/*.tasks.yaml`
- 每任务含：`inputs`、`outputs`、`owner_scope`、`verify`（可执行命令）、`rollback`
- **完成 = verify 命令 exit 0**，非主观描述

### 3.3 范围策略（Scope）

| scope | 允许目录 |
|-------|----------|
| web | `apps/web/**` |
| api | `apps/api/**` |
| worker | `apps/worker/**` |
| backend | api + worker |
| contract | `packages/**` |
| all | 全仓库 |

**改代码后必做两步**（本地与 CI 一致）：

1. `pnpm agent:scope:auto` → 输出 JSON `{ scope, reason }`（只判定，不拦截）
2. `pnpm agent:scope:<scope>` → 路径校验，违规 exit(1)

### 3.4 质量门禁

| 命令 | 用途 |
|------|------|
| `pnpm agent:gate` | typecheck + lint + test:run（最小门禁） |
| `pnpm agent:s4:mechanical-loop` | Biome 自动修 + gate，最多 3 轮（**仅开发环境**） |
| `pnpm gate:pr` | PR：含 @critical E2E |
| `pnpm gate:release` | 发布：含 @full E2E |

**硬规则**：CI **只验证、不写回源码**；宣称完成前 `pnpm agent:gate` 至少一次 exit 0。

---

## 4. S0–S5 状态机

| 阶段 | 动作 | 完成判定 |
|------|------|----------|
| S0 | 读 AGENTS.md、确认分支/worktree | 上下文就绪 |
| S1 | 技术 Spec + 验收标准 | 用户确认 |
| S2 | 读任务 YAML、拆子任务 | 计划确认 |
| S3 | 改代码 + I.0 scope 校验 | 代码落盘 |
| S4 | mechanical-loop / 认知修验 | gate 全绿 |
| S5 | 交付摘要与证据 | 用户通过 |

**禁止**：未过 S4 说完成、未确认 Spec 直接写代码、CI 自动提交修复。

---

## 5. Multi-Agent（Git Worktree）

大需求跨 api + web + shared 时，用 worktree 并行、物理隔离：

| 窗口 | 路径特征 | 只改 |
|------|----------|------|
| 主仓 | `spoken-english-recognition` | `packages/**`（契约） |
| 后端 | `*-api` | `apps/api/**`、`apps/worker/**` |
| 前端 | `*-web` | `apps/web/**` |

流程：主仓先定 Schema → 并行 api/web → 各域 gate 通过 → 合并 → `pnpm gate:pr`。

越界指令须拒绝并提示由对应窗口负责。

---

## 6. CI 要点

PR 触发 `agent-ready-gate.yml`：`pnpm install` → `agent-ci-scope.mjs` 判定 scope → `pnpm agent:scope:<scope>` → `pnpm gate:pr`。

scope 判定：单域 → 该域 scope；跨域 / 未知路径 → `all`。

---

## 7. 设计原则（对照 AI 弱点）

| 弱点 | 机制 |
|------|------|
| 上下文有限 | YAML 结构化索引 |
| 难感知副作用 | shared 单源 + typecheck |
| 无法判断完成 | exit code 门禁 |
| 并发冲突 | worktree + scope 双重隔离 |
| 无记忆 | 每任务 `rollback` 命令 |

**原则**：可执行、可回滚、可审计、有边界、CI 只验证不修复。

---

## 8. 常用命令

```bash
# S3 落盘后（必做）
pnpm agent:scope:auto
pnpm agent:scope:<scope>

# S4
pnpm agent:s4:mechanical-loop
pnpm agent:gate

# PR / 发布
pnpm gate:pr
pnpm gate:release

# E2E（裸跑 playwright 前先）
pnpm test:e2e:preflight --ensure-browsers
pnpm test:e2e
```

---

## 9. 一句话总结

不是「让 AI 写更多代码」，而是让 AI 写的代码**可信、可控、可回滚**——通过任务定义、范围校验、质量门禁，把 LLM Agent 变成可治理的团队成员。

---

*与 `agents/workflow.md`、`ARCHITECTURE.md` 对齐；实现变更以仓库代码为准。*
