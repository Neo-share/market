#!/usr/bin/env sh
set -eu

if [ "${1:-}" = "" ]; then
  echo "Usage: $0 <backup.sql.gz>"
  exit 1
fi

FILE="$1"
if [ ! -f "${FILE}" ]; then
  echo "[restore] backup file not found: ${FILE}"
  exit 1
fi

echo "[restore] restoring ${FILE} to ${POSTGRES_DB:-app}"
gunzip -c "${FILE}" | docker compose exec -T postgres psql \
  -U "${POSTGRES_USER:-app}" \
  -d "${POSTGRES_DB:-app}"

echo "[restore] done"
