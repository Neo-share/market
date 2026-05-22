# 质量清单（Quality targets）

- **单一事实源**：[targets.yaml](./targets.yaml) 列出需门禁覆盖的页面路径与 tRPC 域。
- **Playwright 标签**：`@critical` 由 PR 门禁 `pnpm gate:pr` 执行；`@full` 在发布门禁 `pnpm gate:release` 与夜间任务中跑全量。
- **新增流程**：改路由或新增 procedure 时先更新 `targets.yaml`，再补 Vitest / E2E，最后调整标签映射。
