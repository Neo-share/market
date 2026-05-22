#!/usr/bin/env bash
# PR 门禁：typecheck + lint + 单测 + @critical E2E（desktop 单项目，缩短 CI）
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

cleanup() {
  bash "$ROOT/ops/ci-e2e-stack.sh" stop || true
}
trap cleanup EXIT

pnpm typecheck
pnpm lint
pnpm test:run
pnpm test:e2e:preflight --ensure-browsers
bash "$ROOT/ops/ci-e2e-stack.sh" start
pnpm test:e2e:critical
