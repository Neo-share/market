#!/usr/bin/env sh
set -eu

BASE_URL="${BASE_URL:-http://127.0.0.1}"

echo "[check] docker compose services"
docker compose ps

echo "[check] api healthz"
curl -fsS "${BASE_URL}/api/healthz" >/dev/null

echo "[check] web home"
curl -fsS "${BASE_URL}/" >/dev/null

echo "[check] ok"
