## Summary

<!-- 1～3 句：做什么、为什么 -->

-

## 计划 vs 实际

<!-- S2 预计改动 vs 实际 diff；若一致可写「与 S2 计划一致」 -->

- **S2 计划摘要**：（链接 `docs/tasks/<需求>.md` 或简述）
- **计划外改动**：（无则填「无」）

## 改动文件清单（实际）

<!-- 由 git 生成，勿手抄遗漏；基线一般为 origin/main -->

```bash
git diff --name-only origin/main...HEAD
```

```text
（粘贴上方命令输出）
```

## Test plan

- [ ] `pnpm agent:scope:auto` → `pnpm agent:scope:<scope>`
- [ ] `pnpm agent:gate`
- [ ] （按需）`pnpm gate:pr` / E2E / 其他

## 风险与后续

<!-- 无则填「无」 -->

-
