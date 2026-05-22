# Agent 指南目录（`agents/`）

本目录用于替代“单文件超长说明”，按主题组织 AI Agent 执行规范，便于维护与检索。

---

## 建议阅读路径

### A. 新需求实现（默认路径）

1. `workflow.md`
2. `../ARCHITECTURE.md`
3. `project-baseline.md`
4. `engineering-rules.md`
5. `commands-checklist.md`

### B. 修 Bug / 小改动

1. `engineering-rules.md`
2. `commands-checklist.md`
3. `pitfalls.md`

### C. 多 Agent 协作

1. `workflow.md`（先看阶段二）
2. `../ARCHITECTURE.md`（明确跨域边界）
3. `engineering-rules.md`
4. `commands-checklist.md`

---

## 文档索引

- `workflow.md`：Agent 自动执行主流程（状态机、**`B.1` 外部交互前环境自检**、**`B.1a` E2E 前自检**、**`G.1` 同会话 follow-up**、门禁、回滚、交付）。
- `../ARCHITECTURE.md`：系统目标、分层职责、关键数据流（架构主文档）。
- `project-baseline.md`：技术栈、分层与目录约定。
- `engineering-rules.md`：强制工程约束与命名规范。
- `commands-checklist.md`：命令清单、交付前必跑项。
- `agent-orchestration.tasks.yaml`：自动化编排机读入口（S2/S3/S4 必读）。
- `s2-task-plan-template.md`：S2 人读任务计划模板（预计改动文件清单）。
- `pitfalls.md`：高频错误与防踩坑建议。

---

## 自动化编排机读入口（必读）

- 入口文件：`agents/agent-orchestration.tasks.yaml`
- 子域任务：`agents/tasks/*.tasks.yaml`
- 执行要求：在 `S2 任务计划`、`S3 实施执行`、`S4 验证门禁` 阶段必须读取。
- 使用方式：先读取入口文件，再按 `task_catalog` 读取子域任务；改代码后执行 **`pnpm agent:scope:auto`**，再按 JSON 中的 **`scope`** 跑 **`pnpm agent:scope:<scope>`**（与 `owner_scope` / CI 对齐，详见 `commands-checklist.md`）。

---

## 人读可见性 — 改动范围人类确认（强制）

凡 **S3 会落库** 的需求，人类须在写代码前 **明确确认改动范围**。详见 `workflow.md` **F.6**、**G.2**。

| 阶段 | 人看什么 | 位置 | 是否须人类确认 |
|------|----------|------|----------------|
| S1 | 预计触点（模块级） | 对话内 Spec | Spec 确认 |
| S2 | 预计改动文件（文件级） | 对话 + `s2-task-plan-template.md` | **范围确认（强制）** |
| 归档 | TASK 持久化 | `docs/tasks/<需求>.md` | 与 S2 同步 |
| 提 PR | 实际 diff + 计划对比 | `.github/pull_request_template.md` | 交付审核 |

**无例外**：单层、小改、修 Bug、follow-up 均须列具体文件路径并获人类确认，不得以「改动小」跳过。

---

## 与外部文档关系（补充/归档）

- 架构信息优先读取仓库根目录 `ARCHITECTURE.md`（非 `docs/*`）。
- `docs/*` 不作为 Agent 默认执行输入。
- 外部文档仅作背景说明与模板补充，不替代 `agents/workflow.md`。
- 仅在用户明确要求历史模板/示例时再查：
  - `docs/visual-work-flow/MULTI_AGENT_WORKFLOW.md`
  - `docs/visual-work-flow/AI_WORKFLOW.md`
  - `docs/WORKFLOW_GUIDE.md`

当本目录与外部文档冲突时，以 `AGENTS.md` 与 `agents/workflow.md` 为准，并及时同步更新。
