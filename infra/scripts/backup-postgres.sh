#!/usr/bin/env bash
set -euo pipefail

# Creates a compressed PostgreSQL dump from the compose postgres service.
# Usage:
#   BACKUP_DIR=./backups ./infra/scripts/backup-postgres.sh

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

BACKUP_DIR="${BACKUP_DIR:-$ROOT_DIR/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
OUTPUT_FILE="$BACKUP_DIR/postgres_${TIMESTAMP}.sql.gz"

mkdir -p "$BACKUP_DIR"

POSTGRES_USER="${POSTGRES_USER:-app}"
POSTGRES_DB="${POSTGRES_DB:-app}"

echo "[backup] writing dump to $OUTPUT_FILE (user=$POSTGRES_USER db=$POSTGRES_DB)"
docker compose exec -T postgres pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB" \
  | gzip -9 > "$OUTPUT_FILE"

echo "[backup] cleanup files older than ${RETENTION_DAYS} days"
find "$BACKUP_DIR" -type f -name 'postgres_*.sql.gz' -mtime +"$RETENTION_DAYS" -delete

echo "[backup] done"
