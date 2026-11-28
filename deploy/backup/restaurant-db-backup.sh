#!/usr/bin/env bash
set -euo pipefail

STACK_DIR="/srv/restaurant-stack"
BACKUP_DIR="${STACK_DIR}/backups"
ENV_FILE="${STACK_DIR}/.env"
RETENTION_DAYS=14

mkdir -p "${BACKUP_DIR}"
chmod 750 "${BACKUP_DIR}"

# Read only POSTGRES_DB and POSTGRES_USER without executing arbitrary shell code
POSTGRES_DB="$(awk -F= '/^POSTGRES_DB=/{print substr($0, index($0,$2)); exit}' "${ENV_FILE}" 2>/dev/null || true)"
POSTGRES_USER="$(awk -F= '/^POSTGRES_USER=/{print substr($0, index($0,$2)); exit}' "${ENV_FILE}" 2>/dev/null || true)"
POSTGRES_DB="${POSTGRES_DB:-la_recette}"
POSTGRES_USER="${POSTGRES_USER:-la_recette}"

TIMESTAMP="$(date -u +%Y%m%d-%H%M%S)"
TMP_FILE="${BACKUP_DIR}/.tmp-la-recette-${TIMESTAMP}.dump"
FINAL_FILE="${BACKUP_DIR}/la-recette-${TIMESTAMP}.dump"

trap 'rm -f "${TMP_FILE}"' EXIT

docker exec la-recette-db pg_dump -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" -Fc > "${TMP_FILE}"

if [ ! -s "${TMP_FILE}" ]; then
  echo "Backup failed: dump file is empty" >&2
  exit 1
fi

chmod 600 "${TMP_FILE}"
mv "${TMP_FILE}" "${FINAL_FILE}"
trap - EXIT

find "${BACKUP_DIR}" -maxdepth 1 -type f -name 'la-recette-*.dump' -mtime +"${RETENTION_DAYS}" -delete

echo "✓ PostgreSQL backup saved: ${FINAL_FILE} ($(du -h "${FINAL_FILE}" | cut -f1))"
