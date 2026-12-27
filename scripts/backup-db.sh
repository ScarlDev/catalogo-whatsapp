#!/usr/bin/env bash
set -euo pipefail

# Respaldo automático de PostgreSQL en Podman con retención de 14 días.
# Uso manual: ./scripts/backup-db.sh
# Uso en cron (diario 03:00): 0 3 * * * /ruta/al/proyecto/scripts/backup-db.sh >> /ruta/al/proyecto/backups/cron.log 2>&1

PROYECTO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="${ENV_FILE:-$PROYECTO_DIR/.env.production}"
CONTAINER_NAME="${CONTAINER_NAME:-catalogo_postgres_prod}"
BACKUP_DIR="${BACKUP_DIR:-$PROYECTO_DIR/backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

if [[ -f "$ENV_FILE" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

PG_USER="${POSTGRES_USER:-catalogo}"
PG_DB="${POSTGRES_DB:-catalogo_prod}"

mkdir -p "$BACKUP_DIR"

TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
OUT_FILE="$BACKUP_DIR/${PG_DB}_${TIMESTAMP}.sql.gz"

echo "[$(date -Iseconds)] Iniciando respaldo de $PG_DB desde contenedor $CONTAINER_NAME..."
podman exec "$CONTAINER_NAME" pg_dump -U "$PG_USER" -d "$PG_DB" --no-owner --no-privileges | gzip > "$OUT_FILE"

if [[ ! -s "$OUT_FILE" ]]; then
  echo "[$(date -Iseconds)] ERROR: El archivo de respaldo quedó vacío." >&2
  rm -f "$OUT_FILE"
  exit 1
fi

find "$BACKUP_DIR" -name "${PG_DB}_*.sql.gz" -type f -mtime +"$RETENTION_DAYS" -delete
echo "[$(date -Iseconds)] Respaldo completado: $OUT_FILE ($(du -h "$OUT_FILE" | cut -f1))"
