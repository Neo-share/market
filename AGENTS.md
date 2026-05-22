# AI Agent 工作入口（项目级）

进入任何任务前，先读本文件，再按导航进入 `agents/` 目录中的对应文档。

---

## 1. 快速导航

| 文档 | 作用 |
|---|---|
| `agents/README.md` | 导航总览、按任务选择阅读路径 |
| `ARCHITECTURE.md` | 项目整体架构主文档（系统目标/分层/关键数据流） |
| `agents/workflow.md` | Agent 自动执行主工作流（状态机、**B.1 / B.1a** 自检、**I.0** 范围校验、门禁、回滚） |
| `agents/project-baseline.md` | 技术栈与 monorepo 目录基线 |
| `agents/engineering-rules.md` | 核心工程约束、命名规范、禁止事项 |
| `agents/commands-checklist.md` | 常用命令与交付前检查清单 |
| `agents/agent-orchestration.tasks.yaml` | 自动化编排机读入口（S2/S3/S4 必读） |
| `agents/pitfalls.md` | 常见误区与规避策略 |

---

## 2. 执行顺序（必须）

1. 确认上下文：仓库根目录、当前分支、是否 worktree。
2. 读取 `agents/README.md`，确定本次任务类型。
3. 读取 `ARCHITECTURE.md` 与 `agents/project-baseline.md`，对齐系统分层、关键数据流与目录边界。
4. 读取 `agents/workflow.md`（含 **`B.1` 外部交互前环境自检**、**`B.1a` E2E 前自检**、**`I.0` 改代码后范围校验**）与 `agents/engineering-rules.md`，锁定执行状态机与工程硬约束。
5. 在 S2/S3/S4 阶段，读取 `agents/agent-orchestration.tasks.yaml` 与 `task_catalog` 指向的子域 tasks 文件。
6. 按需读取 `agents/commands-checklist.md`，对齐命令与 DoD。
7. 严格按流程执行：先明确需求，再实施，再验证，再报告。
8. 除非用户明确要求，不读取 `docs/*` 作为执行规范输入。

文档优先级（冲突处理）：

1. `AGENTS.md`
2. `agents/workflow.md` + `agents/engineering-rules.md`
3. 其他 `agents/*`
4. `docs/*`（仅补充/归档，不作为主规范）

---

## 3. 最低强制约束（摘要）

- 所有请求/响应 schema 以 `packages/shared/schemas` 为单一事实源。
- 业务接口默认走 tRPC；前端不得裸调 `/trpc`。
- `PrismaClient` 仅使用 `@repo/db` 单例。
- 环境变量通过 `src/config/env.ts`（Zod 校验）集中导出。
- 禁止提交 `console.log`、临时调试代码、未清理 TODO。
- 未完成验证（类型、lint、测试）不得报告“完成”。
- **S1/S2 默认须人类确认**；**S3–S4** 在 S2 通过后默认自主修验（机械脚本 + Agent 认知闭环）见 `agents/workflow.md` **G**、**I** 与 `.cursor/rules/agent-autonomy-s2-s4.mdc`；**改代码后须完成 I.0**：`pnpm agent:scope:auto` → `pnpm agent:scope:<scope>`（与 CI `agent-ready-gate` 同序，详见 `agents/commands-checklist.md`）；**CI 只跑门禁与报告，不修改代码**，一切落盘修改在开发环境完成（**I.1**）。
- **同会话细化需求（follow-up）**：会话已走过工作流后，后续小步补充默认至少 **极简 S1 + I.0（有落库）+ S4**，不得以「改动小」跳过；见 `agents/workflow.md` **G.1**。
- 执行可能依赖网络、数据库、容器或外部 API 的 Shell/MCP 等命令前，须按 `agents/workflow.md` **`B.1`** 做环境自检；跑 E2E / Playwright 还须遵守 **`B.1a`**；未就绪时须说明阻塞与建议，不得盲目重试。

完整规则见 `agents/engineering-rules.md` 与 `agents/workflow.md`。
