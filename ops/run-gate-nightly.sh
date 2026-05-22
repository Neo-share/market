#!/usr/bin/env bash
# 夜间全量：当前与 gate:release 一致；可在后续接入覆盖率或重复执行策略
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
exec bash "$ROOT/ops/run-gate-release.sh"
