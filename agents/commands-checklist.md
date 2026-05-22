# 常用命令与交付检查清单

---

## 1. 常用命令

```bash
# 安装依赖
pnpm install

# 开发
pnpm dev
pnpm --filter @app/web dev
pnpm --filter @app/api dev
pnpm --filter @app/worker dev

# 数据库
pnpm db:generate
pnpm db:migrate
pnpm db:push
pnpm db:studio

# 校验与测试
pnpm typecheck
pnpm check
pnpm test --run
pnpm test:e2e:preflight --ensure-browsers
pnpm test:e2e
pnpm agent:gate
# 机械修复 + 门禁（一轮，仅开发环境执行，不在 CI 中用于写库）
pnpm agent:autoverify
# S4 机械多轮修验（Biome 后再 gate，默认 3 轮；仅开发环境，勿在 CI 当修复手段）
pnpm agent:s4:mechanical-loop
# PR 级完整门禁（含 @critical E2E，需 Docker）
pnpm gate:pr
# 发布前全量（含 @full E2E）
pnpm gate:release
# 夜间全量回归（含质量巡检）
pnpm gate:nightly

# Agent 范围校验（与 CI agent-ready-gate 对齐；改代码后推荐）
# 1）自动判定本次改动落在哪个域（输出一行 JSON，含 scope / reason）
pnpm agent:scope:auto
# 2）按 JSON 中的 scope 执行对应脚本（示例：scope 为 web 时）
pnpm agent:scope:web
# 亦可手动指定（与上一步结果一致即可）
pnpm agent:scope:api
pnpm agent:scope:worker
pnpm agent:scope:backend
pnpm agent:scope:contract
pnpm agent:scope:all

# Docker 基础依赖
pnpm docker:up
pnpm docker:down
pnpm docker:prod
```

---

## 2. 交付前检查（DoD）

- 类型检查通过（`pnpm typecheck`）
- 格式与 lint 通过（`pnpm check`）
- 单测与集成测试通过（`pnpm test --run`）
- **范围校验（改代码后）**：`pnpm agent:scope:auto`，再执行 **`pnpm agent:scope:<scope>`**（`<scope>` 取上一条命令 JSON 中的 `scope` 字段，与 GitHub `agent-ready-gate` 一致）
- 自动化门禁通过（`pnpm agent:gate` 或合并前 `pnpm gate:pr`）
- 前端任务的 E2E/视觉回归通过（`pnpm test:e2e`；发布前 `pnpm gate:release`）；跑 E2E 须遵守 `agents/workflow.md` **B.1a**（裸 `playwright test` 前须 `pnpm test:e2e:preflight --ensure-browsers`，或仅用已封装自检的 `pnpm test:e2e*` / `pnpm gate:*`）
- 需要夜间巡检的任务，补跑 `pnpm gate:nightly`
- 清理调试代码和临时注释
- 变更说明与风险点已清晰反馈
- **人读可见性**（见 `workflow.md` **F.6**、**G.2**）：S2 已列预计改动文件且 **人类已确认范围**；S5/PR 已附 `git diff --name-only` 实单并与计划对比（有漂移须说明）

---

## 3. 提交信息格式

统一使用：

`AI: #<ID> <简洁描述>`

说明：

- `<ID>` 取当前分支上一条提交中的任务 ID；取不到用 `000000`。
- 描述使用祈使句，简洁、聚焦关键改动。
