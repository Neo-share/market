---
name: workflow-driven-requirements
description: 强制按本仓库 agents/workflow.md 的 S0–S5 状态机执行需求（先上下文与 Spec、再任务计划、再实现、再门禁、再交付报告），禁止未确认即跨阶段写代码。在用户说「按工作流」「走 workflow」「S0–S5」「严格流程」「agent 工作流」「需求按规范执行」或 @ 本 skill 时启用。
---

# 需求按工作流执行（S0–S5）

## 何时启用

用户在以下任一情况提需求时，**必须先完整阅读本 Skill**，再按阶段执行（不可直接跳到改代码，除非用户给出 workflow.md 允许的显式豁免，见文末）：

- 明确要 **按工作流 / workflow / S0–S5 / 状态机** 做需求；
- 要求 **Spec → 计划 → 实现 → 验证 → 报告** 全套；
- 提到 **agents/workflow**、**agent-orchestration**、**门禁** 与需求一并交付；
- 使用 `@workflow-driven-requirements` 或等价方式绑定本 Skill。

## 权威文档（按顺序读）

1. 仓库根目录 `AGENTS.md`（总入口与强制约束摘要）
2. `agents/README.md`（选读路径与索引）
3. **`agents/workflow.md`**（主状态机：唯一执行顺序与禁止事项）
4. `agents/engineering-rules.md`（工程硬约束）
5. **进入 S2 起**：`agents/agent-orchestration.tasks.yaml`，再按其 `task_catalog` 读 `agents/tasks/*.tasks.yaml`
6. 验证与命令细节：`agents/commands-checklist.md`

> `docs/visual-work-flow/*` 等仅作背景；**不替代** `workflow.md`（与 AGENTS 优先级一致）。

## 状态机（必须遵守）

来自 `workflow.md`，**禁止跨状态跳转**（例如未完成 S2 不得进入 S3）：

```text
S0 上下文确认 → S1 需求结构化（Spec）→ S2 任务计划 → S3 实施 → S4 验证门禁 → S5 交付报告
```

## 各阶段最小产出（对话中显式写出）

### S0 上下文确认

- 用命令或已知信息确认：`git rev-parse --show-toplevel`、`git branch --show-current`；判断是否 worktree（见 `.cursor/rules/worktree.mdc`），写明 **可改目录边界**。
- 输出 **`S0 需求上下文包`**：原始需求、澄清结论（如有）、约束边界、`root / branch / scope / 任务类型`。

### S1 需求结构化（Spec）

- 输出技术 **Spec**：功能目标、**验收标准**、影响层（shared / db / api / worker / web / admin）、**预计触点**（模块级 3～5 项，见 `workflow.md` **F.6**）、风险与边界、是否多 Agent。
- **默认暂停（必须）**：产出 Spec 后 **停止**，请用户确认或修订；**不得**未确认即进入 S2 或 S3。
- **通过**：用户明确确认（如「Spec 已确认 / 按此 Spec 执行」），或用户 **显式豁免**（如「S1 免确认 / 直接执行 / 跳过细化 Spec」——仍须先给极简 Spec 要点）。

### S2 任务计划

- 仅在 S1 通过后进入。
- 读取 **`agents/agent-orchestration.tasks.yaml`** 与子域 **`agents/tasks/*.tasks.yaml`**；拆分任务、执行模式（单 Agent / 多 Agent）、每步 **verify** 与回滚思路。
- 按 **`agents/s2-task-plan-template.md`** 产出 **预计改动文件清单**（**必填**）；**必须**写入 **`docs/tasks/<需求简称>.md`**（自 `docs/tasks/_TEMPLATE.md` 复制；follow-up 在上游 TASK 追加）。
- **改动范围确认（强制，G.2）**：产出文件清单后 **暂停**，请用户 **明确确认改动范围**（如「范围已确认 / 按此清单执行」）；**不得**未确认即进入 S3。
- **通过**：用户 **明确确认预计改动文件清单**。「S1+S2 均按你草案执行」视为已含范围确认，但草案 **须已列出具体文件路径**。「S2 免确认」**不可**豁免范围确认（仅可豁免任务拆分细节）。

### S3 实施执行

- 仅在 **S2 改动范围已获人类确认**（**G.2**）后进入；**不得**改动清单外文件（超出须回 S2 重新确认）。
- **外部交互前**：在运行任何依赖网络、数据库、Docker、出站请求或 MCP 外部服务的命令之前，须先按 `workflow.md` **`B.1`** 完成环境自检并给出结论；未就绪时说明阻塞与建议，不得盲目重试。
- **E2E / Playwright 前**：须遵守 `workflow.md` **`B.1a`**（裸 `playwright test` 前须 `pnpm test:e2e:preflight --ensure-browsers`；优先 `pnpm test:e2e*` / `pnpm gate:*`）。
- 复杂任务优先 **先补失败用例再实现**（见 `workflow.md`「复杂任务」分支）。
- **S3 落库后（I.0，必做）**：`pnpm agent:scope:auto` → 按 JSON 的 `scope` 执行 `pnpm agent:scope:<scope>`；**不得**只跑 auto 而跳过第二步（与 CI `agent-ready-gate` 同序）。

### S4 验证门禁

- 若本轮含 S3 落库且尚未完成 **I.0**，**先完成 I.0** 再跑门禁。
- 在运行 `pnpm agent:gate` / `pnpm agent:s4:mechanical-loop` 等可能触发 **B.1** 所列依赖的命令前，先完成 **`B.1` 环境自检**（若适用）。
- 在运行 **`pnpm test:e2e*`**、**`pnpm gate:pr`**、**`pnpm gate:release`**、**`pnpm gate:nightly`** 或裸 **`pnpm exec playwright test`** 前，须遵守 **`B.1a`**（见 `workflow.md`）。
- **机械阶段（优先）**：`pnpm agent:s4:mechanical-loop`（或等价 `pnpm agent:autoverify`）。
- **仍红则智能体修验循环**：改代码 → 若有新落库补 **I.0** → 再跑机械/门禁，直至 `pnpm agent:gate` 绿或触顶（见 `workflow.md` **I.3**）。
- **禁止**在门禁未通过时宣称完成。

### S5 交付报告

- 改动摘要、**计划 vs 实际**（S2 预计文件 vs `git diff --name-only` 实单）、**验证证据**（命令与结果）、风险与后续建议。
- **必须**回填 `docs/tasks/<需求>.md` 的 **§5 计划 vs 实际**；提 PR 时按 **`.github/pull_request_template.md`** 填写实单清单。
- 多 Agent 场景附加交接说明（格式见 `docs/visual-work-flow/MULTI_AGENT_WORKFLOW.md` 附录，按需查阅）。

## 与「小改动 / 修 Bug」路径的关系

`agents/README.md` 的 **路径 B（修 Bug / 小改动）** 可略读 workflow，但**本 Skill 一旦启用**，一律走 **路径 A + 全状态机**，不得以「改动小 / 单层 / 修 Bug」为由跳过 **改动范围人类确认**（**G.2**）；若用户只想快速修一行，应请用户 **关闭本 Skill** 或明确 **豁免**（见下；**范围确认不可豁免**）。

## 显式豁免（仅在用户说清楚时允许）

- **改动范围确认（G.2）不可豁免**；以下仅针对 Spec / 任务拆分细节：
- S1：用户「明确要求直接执行 / S1 免确认 / 跳过细化 Spec」——仍须先输出**极简 Spec 要点**，并进入 S2 完成范围确认。
- S2：用户「S2 免确认 / 直接实现」——**仅**可跳过任务拆分细节的二次确认，**不可**跳过 **预计改动文件清单** 与人类范围确认。
- 「S1+S2 均按你草案执行」：视为已确认范围，草案 **须含具体文件路径**。
- 用户声明 **`【免审核】`** 时的收尾规则以 `workflow.md` **H**、**F.5** 为准。
- 用户明确 **「仅执行 S0+S3+S4+S5，跳过 S1/S2」** 时，须在回复中记录 **豁免原因与风险**，否则仍默认全阶段。

## 同会话细化需求（Follow-up）

本 Skill 启用后，**同一会话**内对进行中/已交付需求的补充（如「再加 Tooltip」）默认走 `workflow.md` **G.1** 最低路径：

- **必须**：极简 S1（2～5 条验收要点 + **预计改动文件具体路径**）+ **人类确认改动范围（G.2，不可豁免）** + 有落库时的 **I.0** + **S4**
- **可省略**：S0 全量重做、S2 完整任务拆分（verify 写在 S1；在上游 TASK **Follow-up** 节追加范围）
- **不得**以「改动小 / 延续上一轮 / follow-up 免确认」跳过 **范围确认**、I.0 或 S4
- 用户说 **「补工作流」**：对已落库的 follow-up 补 **S1 补录 + I.0 + S4 + S5**
- 仅当用户**明确豁免**（如「免 S4」）时方可跳过对应阶段，并须在对话中记录范围

## 与 `pm-to-implementation` Skill 的关系

- **`pm-to-implementation`**：偏「产品话术 → 技术落点拆解」。
- **本 Skill**：偏「流程与门禁、可审计交付」。
- 两者可同时启用：先用本 Skill 锁阶段与验证，再用 pm skill 补全实现清单。
