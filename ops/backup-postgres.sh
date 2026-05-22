#!/usr/bin/env sh
set -eu

BACKUP_DIR="${BACKUP_DIR:-./backups}"
TS="$(date +%Y%m%d-%H%M%S)"
FILE="${BACKUP_DIR}/app-${TS}.sql.gz"

mkdir -p "${BACKUP_DIR}"

echo "[backup] writing ${FILE}"
docker compose exec -T postgres pg_dump \
  -U "${POSTGRES_USER:-app}" \
  -d "${POSTGRES_DB:-app}" | gzip > "${FILE}"

echo "[backup] done"
