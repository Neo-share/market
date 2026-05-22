#!/usr/bin/env bash
# 发布前门禁：全量 E2E（含 @full）+ 与 PR 相同的基础质量链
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
pnpm test:e2e
