#!/usr/bin/env bash
# Prueba de restauración en un entorno AISLADO: no toca la base ni los volúmenes de producción.
#
# Descifra un paquete de deploy/respaldar.sh, lo carga en un MySQL temporal (red propia, sin puertos),
# revisa que haya datos, que los volúmenes se puedan abrir y que n8n tenga su base, y mide el tiempo.
# Deja una línea en deploy/.restauraciones como evidencia (fecha, paquete, tiempo, conteos).
#
# Uso (en el VPS o en cualquier equipo con Docker y openssl):
#   BACKUP_PASSPHRASE='…' bash deploy/probar-restauracion.sh /opt/bva-respaldos/bva-2026-12-10-0330.tar.enc
#   bash deploy/probar-restauracion.sh r2:bva-respaldos/bva-2026-12-10-0330.tar.enc   # lo baja con rclone
# Sin BACKUP_PASSPHRASE en el entorno, la toma de deploy/.env.
#
# Para pasar a producción después de un desastre, ver «Recuperar BVA en otro servidor» en docs/despliegue.md.
set -euo pipefail

main() {
  local source="${1:-}"
  [[ -n "$source" ]] || { echo "Uso: bash deploy/probar-restauracion.sh <paquete.tar.enc | remoto:ruta>" >&2; exit 2; }
  local APP_DIR
  APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
  local passphrase="${BACKUP_PASSPHRASE:-}"
  [[ -n "$passphrase" || ! -f "$APP_DIR/deploy/.env" ]] || passphrase="$(grep -E '^BACKUP_PASSPHRASE=' "$APP_DIR/deploy/.env" | tail -n 1 | cut -d= -f2- || true)"
  [[ -n "$passphrase" ]] || { echo "Falta BACKUP_PASSPHRASE." >&2; exit 2; }

  local started=$SECONDS
  WORK="$(mktemp -d)"
  SUFFIX="$(date +%s)"
  trap cleanup EXIT

  local bundle="$source"
  if [[ ! -f "$source" ]]; then
    log "Descargando $source"
    rclone copy "$source" "$WORK/dl" && rclone copy "$source.sha256" "$WORK/dl" 2>/dev/null || true
    bundle="$WORK/dl/$(basename "$source")"
    [[ -f "$bundle" ]] || { echo "No se pudo obtener $source" >&2; exit 1; }
  fi
  if [[ -f "$bundle.sha256" ]]; then
    log "Verificando suma SHA-256"
    (cd "$(dirname "$bundle")" && sha256sum -c "$(basename "$bundle").sha256")
  fi

  log "Descifrando"
  mkdir -p "$WORK/pkg"
  BACKUP_PASSPHRASE="$passphrase" openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass env:BACKUP_PASSPHRASE -in "$bundle" \
    | tar -C "$WORK/pkg" -xf -
  for f in bva.sql.gz files.tar.gz n8n-data.tar.gz env REVISION; do
    [[ -f "$WORK/pkg/$f" ]] || { echo "El paquete no trae $f" >&2; exit 1; }
  done

  log "MySQL temporal (aislado)"
  local root_pw db
  root_pw="$(openssl rand -hex 16)"
  db="$(grep -E '^DB_NAME=' "$WORK/pkg/env" | cut -d= -f2- || true)"; db="${db:-bva_saas}"
  docker network create --internal "bva-prueba-$SUFFIX" >/dev/null
  docker run -d --name "bva-prueba-mysql-$SUFFIX" --network "bva-prueba-$SUFFIX" -e MYSQL_ROOT_PASSWORD="$root_pw" mysql:8.4 >/dev/null
  local i
  for ((i = 1; i <= 60; i++)); do
    docker exec "bva-prueba-mysql-$SUFFIX" mysqladmin ping -uroot -p"$root_pw" --silent >/dev/null 2>&1 && break
    sleep 2
  done
  # La imagen reinicia mysqld tras inicializar: se espera a que acepte una consulta real.
  for ((i = 1; i <= 30; i++)); do
    sql "$root_pw" "SELECT 1" >/dev/null 2>&1 && break
    sleep 2
  done

  log "Cargando el volcado"
  gzip -dc "$WORK/pkg/bva.sql.gz" | docker exec -i -e MYSQL_PWD="$root_pw" "bva-prueba-mysql-$SUFFIX" mysql -uroot

  log "Revisando datos"
  local tables tenants users migrations
  tables="$(sql "$root_pw" "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='$db'")"
  tenants="$(sql "$root_pw" "SELECT COUNT(*) FROM \`$db\`.tenants")"
  users="$(sql "$root_pw" "SELECT COUNT(*) FROM \`$db\`.users")"
  migrations="$(sql "$root_pw" "SELECT COUNT(*) FROM \`$db\`.schema_migrations" 2>/dev/null || echo '?')"
  echo "Tablas: $tables · empresas: $tenants · usuarios: $users · migraciones: $migrations"
  [[ "$tables" -gt 0 && "$tenants" -gt 0 ]] || { echo "La base restaurada está vacía." >&2; exit 1; }

  log "Revisando volúmenes"
  local files n8n_db
  files="$(tar -tzf "$WORK/pkg/files.tar.gz" | grep -vc '/$' || true)"
  # Se lista completo antes de buscar: con grep -q en tubería, tar recibe SIGPIPE y pipefail lo da por fallo.
  local n8n_list
  n8n_list="$(tar -tzf "$WORK/pkg/n8n-data.tar.gz")"
  grep -q 'database.sqlite$' <<<"$n8n_list" && n8n_db="sí" || n8n_db="no"
  echo "Archivos subidos: $files · base de n8n: $n8n_db · revisión: $(cut -c1-7 "$WORK/pkg/REVISION")"
  [[ "$n8n_db" == "sí" ]] || { echo "El respaldo de n8n no trae database.sqlite." >&2; exit 1; }

  local elapsed=$((SECONDS - started))
  log "Restauración comprobada en ${elapsed} s"
  printf '%s\t%s\t%ss\ttablas=%s empresas=%s usuarios=%s archivos=%s\n' \
    "$(date '+%F %T')" "$(basename "$bundle")" "$elapsed" "$tables" "$tenants" "$users" "$files" >> "$APP_DIR/deploy/.restauraciones"
  echo "Evidencia guardada en deploy/.restauraciones"
}

WORK=""
SUFFIX=""
log() { printf '\n==> %s\n' "$*"; }
sql() { docker exec -e MYSQL_PWD="$1" "bva-prueba-mysql-$SUFFIX" mysql -uroot -N -B -e "$2"; }
cleanup() {
  [[ -n "$SUFFIX" ]] && { docker rm -f "bva-prueba-mysql-$SUFFIX" >/dev/null 2>&1 || true; docker network rm "bva-prueba-$SUFFIX" >/dev/null 2>&1 || true; }
  [[ -n "$WORK" ]] && rm -rf "$WORK"
  return 0
}

main "$@"
