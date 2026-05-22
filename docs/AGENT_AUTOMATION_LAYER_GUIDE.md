# Agent 自动化层技术架构与使用指南（2026-05 更新）

> 状态：团队人读文档（可操作）。  
> 执行规范以 [AGENTS.md](../AGENTS.md) 与 `agents/*` 主规范文件为准。

---

## 1. 文档目标与适用对象

本文聚焦“自动化执行层”，回答四个问题：

1. Agent 自动化层由哪些组件组成，职责如何拆分。
2. S0-S5 工作流中，自动化层在哪些阶段生效。
3. 本地与 CI 分别执行哪些门禁命令。
4. 如何维护 `*.tasks.yaml` 与 scope 策略，避免规则漂移。

适用对象：

- Web / API / Worker / Shared 研发同学
- 维护 workflow、CI 门禁、Agent 规范的同学
- 使用 Cursor/Agent 协作开发的项目成员

---

## 2. 自动化层边界

本指南只覆盖“执行控制层”，不替代业务架构文档：

- 业务与系统架构：`ARCHITECTURE.md`、`docs/ARCHITECTURE_GUIDE.md`
- Agent 执行状态机：`agents/workflow.md`
- 工程硬约束：`agents/engineering-rules.md`

自动化层的目标是把“规则”变成“可执行、可判定、可回滚”的流程。

---

## 3. 架构总览

### 3.1 分层结构

| 层 | 关键文件 | 职责 |
|---|---|---|
| 上下文与规范层 | `AGENTS.md`、`agents/README.md`、`ARCHITECTURE.md`、`agents/project-baseline.md`、`agents/workflow.md`、`agents/engineering-rules.md` | 约束读取顺序、状态机、工程规则、架构边界 |
| 机读编排入口层 | `agents/agent-orchestration.tasks.yaml` | 声明 `task_catalog`、`execution_policy`、全局任务 |
| 子域任务层 | `agents/tasks/*.tasks.yaml` | 按域定义任务、verify、rollback、高风险审批 |
| 范围策略层 | `ops/agent-scope-check.mjs`、`ops/agent-ci-scope.mjs` | 越界拦截、scope 自动判定 |
| 质量门禁层 | `pnpm agent:gate`、`pnpm gate:pr`、`pnpm gate:release`、`pnpm gate:nightly` | 本地最小门禁、PR门禁、发布门禁、夜间巡检 |
| CI 执行层 | `.github/workflows/agent-ready-gate.yml`、`release-gate.yml`、`nightly-gate.yml` | 自动触发质量链并沉淀失败产物 |
| E2E 支撑层 | `ops/run-gate-*.sh`、`ops/ci-e2e-stack.sh` | 拉起依赖栈、执行 Playwright、失败自动清理 |

### 3.2 执行关系图（本地 + CI）

```mermaid
flowchart TD
    A[AGENTS.md / workflow.md / ARCHITECTURE.md] --> B[agent-orchestration.tasks.yaml]
    B --> C[agents/tasks/*.tasks.yaml]
    C --> D[pnpm agent:scope:<scope>]
    D --> E[pnpm agent:gate 或 gate:pr/release/nightly]
    E --> F[通过后交付]
    E --> R[失败按 rollback 回退]

    B --> CI[GitHub Actions]
    CI --> S[ops/agent-ci-scope.mjs]
    S --> D
    CI --> E
```

---

## 4. 与 S0-S5 的映射关系

结合 `agents/workflow.md`：

- **S0 上下文确认**
  - 必读：`AGENTS.md`、`agents/README.md`、`ARCHITECTURE.md`、`agents/project-baseline.md`
  - 确认 root/branch/scope/worktree 边界
- **S1 需求结构化**
  - 输出 spec（目标、验收标准、影响层、风险）
- **S2 任务计划**
  - 必读：`agents/agent-orchestration.tasks.yaml` + `task_catalog`
- **S3 实施执行**
  - 执行 `pnpm agent:scope:<scope>` 或 `pnpm agent:scope:auto`
- **S4 验证门禁**
  - 最小门禁 `pnpm agent:gate`，按场景补 `gate:pr/release/nightly`
- **S5 交付报告**
  - 输出变更摘要、验证证据、风险与后续建议

---

## 5. 机读编排文件说明（实践版）

## 5.1 入口文件字段（`agents/agent-orchestration.tasks.yaml`）

- `schema_version`：机读 schema 版本
- `kind` / `name` / `status`：编排目录元信息
- `read_contract`：声明 S2/S3/S4 必须读取入口
- `task_catalog`：子域任务文件清单
- `execution_policy`：scope 检查、质量门禁、高风险要求
- `tasks`：全局任务（输入/输出/verify/rollback）

## 5.2 子任务字段（`agents/tasks/*.tasks.yaml`）

最小字段：

- `id`
- `title`
- `owner_scope`
- `inputs`
- `outputs`
- `verify`
- `rollback`

高风险字段：

- `risk_level: high`
- `approval`（required/stage/approvers/evidence）
- `auto_rollback`（triggers/actions）

---

## 6. Scope 策略详解

## 6.1 支持的 scope

- `web`：`apps/web/**`
- `api`：`apps/api/**`
- `worker`：`apps/worker/**`
- `backend`：`apps/api/** + apps/worker/**`
- `contract`：`packages/**`
- `all`：全仓库
- `auto`：按改动自动判定

## 6.2 自动放行目录/文件

为支持规范与脚本演进，scope 检查默认允许以下路径跨域变更：

- 目录：`agents/`、`docs/`、`ops/`、`.github/workflows/`
- 文件：`AGENTS.md`、`ARCHITECTURE.md`、`package.json`、`pnpm-lock.yaml`

## 6.3 `agent:scope:auto` 判定规则

`ops/agent-ci-scope.mjs` 的核心逻辑：

1. 单域改动 -> 返回该域（`web/api/worker/contract`）
2. 跨域改动 -> 返回 `all`
3. 仅元信息改动 -> 返回 `all`
4. 出现未知目录改动 -> 返回 `all`（保守策略）

---

## 7. 门禁体系与命令矩阵

| 层级 | 命令 | 典型用途 | 内容 |
|---|---|---|---|
| 本地最小门禁 | `pnpm agent:gate` | 日常开发自检 | `typecheck + lint + test:run` |
| PR 门禁 | `pnpm gate:pr` | PR 合并前阻断 | 最小门禁 + `@critical` E2E |
| 发布门禁 | `pnpm gate:release` | 发布前阻断 | 最小门禁 + 全量 E2E（含 `@full`） |
| 夜间巡检 | `pnpm gate:nightly` | 定时回归 | 当前与 `gate:release` 一致，可扩展 |

补充说明：

- `ops/run-gate-pr.sh` / `ops/run-gate-release.sh` 都会调用 `ops/ci-e2e-stack.sh` 拉起依赖并在退出时清理。
- CI 失败时会上传 `playwright-report`、`test-results`、`.ci-logs` 方便定位。
- **策略约定：CI 不修改仓库代码**（不自动提交、不跑写回式 `pnpm check` / 机械修验闭环作为修复手段）；修复在开发环境完成后再推。与 `agents/workflow.md` **I.1 CI 与开发环境职责** 一致。

---

## 8. 本地使用指南

## 8.1 执行已有任务（推荐顺序）

1. 读取 `AGENTS.md` 与 `agents/README.md`
2. 读取 `ARCHITECTURE.md` 与 `agents/project-baseline.md`
3. 读取 `agents/workflow.md` 与 `agents/engineering-rules.md`
4. S2 起读取 `agents/agent-orchestration.tasks.yaml` 与 `task_catalog`
5. 按 `owner_scope` 执行 `pnpm agent:scope:<scope>`
6. 改动完成后执行 `pnpm agent:gate`（按场景补 `gate:pr/release`）
7. 失败按任务 `rollback` 执行回退

常用命令：

```bash
pnpm agent:scope:auto
pnpm agent:scope:web
pnpm agent:scope:api
pnpm agent:scope:worker
pnpm agent:scope:backend
pnpm agent:scope:contract
pnpm agent:scope:all
pnpm agent:gate
pnpm gate:pr
pnpm gate:release
pnpm gate:nightly
```

## 8.2 新增任务（建议流程）

1. 先确定任务所属域（web/api/worker/shared）
2. 在对应 `agents/tasks/*.tasks.yaml` 新增任务项
3. 补齐 `verify` 与 `rollback`
4. 高风险任务必须补 `approval` 与 `auto_rollback`
5. 执行对应 scope + gate 命令验证

## 8.3 新增子域文件

1. 新增 `agents/tasks/<domain>.tasks.yaml`
2. 在入口文件 `task_catalog` 注册
3. 同步 `agents/README.md` 与本指南

---

## 9. CI / PR 使用指南

## 9.1 三条 workflow

| workflow | 触发时机 | 核心步骤 |
|---|---|---|
| `agent-ready-gate` | PR opened/synchronize/reopened/ready_for_review + 手动触发 | 安装依赖 -> scope 自动判定 -> `agent:scope:<scope>` -> `gate:pr` |
| `release-gate` | release published + 手动触发 | 安装依赖 -> `gate:release` |
| `nightly-gate` | 每日 cron + 手动触发 | 安装依赖 -> `gate:nightly` |

## 9.2 PR 失败定位顺序

1. `scope` 失败 -> 改动越界或 scope 判定不符合预期
2. `typecheck/lint/unit` 失败 -> 先修基础质量问题
3. `@critical` E2E 失败 -> 查看上传产物与 `.ci-logs`

---

## 10. FAQ

### Q1：为什么 `agent:scope:web` 会失败？

当前改动可能包含 `apps/api`、`apps/worker` 或 `packages` 等跨域文件。  
可先清理无关改动，或在维护类任务下使用 `agent:scope:all`。

### Q2：什么时候优先用 `agent:scope:auto`？

CI 场景优先 `auto`；本地单域开发优先固定 scope（如 `web`）更严格。

### Q3：只改文档是否要跑门禁？

建议至少跑 `pnpm agent:gate`，并确保 PR 里 `gate:pr` 通过。

### Q4：`base/head` 比较失败会怎样？

`ops/agent-ci-scope.mjs` 会回退为“按本地工作区改动严格判定”，并在 reason 中标注。

---

## 11. 维护约定

自动化层字段、命令或流程发生变化时，必须同步更新：

- `AGENTS.md`
- `agents/README.md`
- `agents/workflow.md`
- `agents/commands-checklist.md`
- 本文档 `docs/AGENT_AUTOMATION_LAYER_GUIDE.md`

目标：保证“机读规则”和“人读说明”持续一致，避免同名概念在不同文档漂移。

---

## 12. 相关文档

- [项目全局架构](../ARCHITECTURE.md)
- [全量人类可读架构指南](./ARCHITECTURE_GUIDE.md)
- [工作流主规范](../agents/workflow.md)
- [部署检查清单](./DEPLOYMENT_CHECKLIST.md)
