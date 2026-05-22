#!/usr/bin/env bash
# CI / 本地：拉起 docker-compose 依赖、迁移数据库、后台启动 web + api，供 Playwright 使用。
# 用法：ops/ci-e2e-stack.sh start | stop
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

LOG_DIR="$ROOT/.ci-logs"
mkdir -p "$LOG_DIR"

COMPOSE_FILE="docker-compose.dev.yml"

wait_postgres() {
  local i
  for i in $(seq 1 60); do
    if docker compose -f "$COMPOSE_FILE" exec -T postgres pg_isready -U app -d app >/dev/null 2>&1; then
      return 0
    fi
    sleep 2
  done
  echo "[ci-e2e-stack] postgres 未在预期时间内就绪" >&2
  return 1
}

wait_http() {
  local url="$1"
  local name="$2"
  local i
  for i in $(seq 1 120); do
    if curl -sf "$url" >/dev/null 2>&1; then
      echo "[ci-e2e-stack] ${name} 已就绪: ${url}"
      return 0
    fi
    sleep 2
  done
  echo "[ci-e2e-stack] ${name} 未就绪: ${url}" >&2
  return 1
}

cmd_start() {
  docker compose -f "$COMPOSE_FILE" up -d
  wait_postgres
  pnpm db:generate
  pnpm db:migrate:deploy
  pnpm db:seed

  nohup pnpm --filter @app/api dev >"$LOG_DIR/ci-api.log" 2>&1 &
  echo $! >"$LOG_DIR/ci-api.pid"
  nohup pnpm --filter @app/web dev >"$LOG_DIR/ci-web.log" 2>&1 &
  echo $! >"$LOG_DIR/ci-web.pid"

  wait_http "http://127.0.0.1:3001/healthz" "api"
  wait_http "http://127.0.0.1:3000/" "web"
}

cmd_stop() {
  if [[ -f "$LOG_DIR/ci-api.pid" ]]; then
    kill "$(cat "$LOG_DIR/ci-api.pid")" 2>/dev/null || true
    rm -f "$LOG_DIR/ci-api.pid"
  fi
  if [[ -f "$LOG_DIR/ci-web.pid" ]]; then
    kill "$(cat "$LOG_DIR/ci-web.pid")" 2>/dev/null || true
    rm -f "$LOG_DIR/ci-web.pid"
  fi
  docker compose -f "$COMPOSE_FILE" down || true
}

case "${1:-}" in
  start) cmd_start ;;
  stop) cmd_stop ;;
  *)
    echo "用法: $0 start|stop" >&2
    exit 2
    ;;
esac
