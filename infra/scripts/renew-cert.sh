#!/usr/bin/env bash
set -euo pipefail

# Renews Let's Encrypt certificates with certbot and reloads nginx.
# Assumes certbot exists on host and nginx container is named "nginx" in compose.

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

echo "[cert] running certbot renew"
certbot renew --quiet

echo "[cert] reloading nginx"
docker compose exec -T nginx nginx -s reload

echo "[cert] done"
