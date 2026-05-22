#!/usr/bin/env bash
set -euo pipefail

# Restores a compressed SQL backup into compose postgres service.
# Usage:
#   ./infra/scripts/restore-postgres.sh ./backups/postgres_20260101_120000.sql.gz

if [[ $# -ne 1 ]]; then
  echo "usage: $0 <backup-file.sql.gz>"
  exit 1
fi

BACKUP_FILE="$1"
if [[ ! -f "$BACKUP_FILE" ]]; then
  echo "backup file not found: $BACKUP_FILE"
  exit 1
fi

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

POSTGRES_USER="${POSTGRES_USER:-app}"
POSTGRES_DB="${POSTGRES_DB:-app}"

echo "[restore] restoring from $BACKUP_FILE (user=$POSTGRES_USER db=$POSTGRES_DB)"
gunzip -c "$BACKUP_FILE" | docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"
echo "[restore] done"
