#!/usr/bin/env bash
# Respaldo completo de BVA, cifrado y fuera del VPS, con aviso externo si falla.
#
# Qué guarda (todo lo necesario para levantar BVA en otro servidor):
#   bva.sql.gz         MySQL completo (mysqldump consistente, --single-transaction)
#   files.tar.gz       archivos subidos por las empresas (volumen files-data)
#   n8n-data.tar.gz    n8n: flujos, credenciales cifradas y configuración (volumen n8n-data)
#   waha.tar.gz        sesiones de WhatsApp (evita pedir el QR otra vez a cada empresa)
#   env                deploy/.env (secretos: por eso el paquete va cifrado)
#   REVISION           commit desplegado
#
# Uso, desde /opt/bva (lo corre cron todos los días, ver docs/despliegue.md):
#   bash deploy/respaldar.sh
#
# Variables en deploy/.env:
#   BACKUP_PASSPHRASE  obligatoria. Clave del cifrado (AES-256). Guárdela TAMBIÉN fuera del VPS (gestor
#                      de contraseñas del equipo): sin ella el respaldo no sirve.
#   BACKUP_REMOTE      destino rclone fuera del VPS, p. ej. r2:bva-respaldos (Cloudflare R2). Vacío = solo local.
#   BACKUP_PING_URL    URL de healthchecks.io (u otro monitor de "señal de vida"). Recibe un ping al
#                      terminar bien y /fail si algo falla; si no llega nada, el monitor avisa por correo.
#   BACKUP_DIR         carpeta local (por defecto /opt/bva-respaldos). Se guardan 7 días.
#   BACKUP_REMOTE_DAYS días que se guardan en el destino remoto (por defecto 30).
set -euo pipefail
# Paquetes y temporales solo legibles por el dueño: llevan los secretos de deploy/.env.
umask 077

main() {
  local APP_DIR
  APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
  cd "$APP_DIR"
  [[ -f deploy/.env ]] || fail "Falta deploy/.env"

  local passphrase remote dir remote_days project stamp bundle
  passphrase="$(env_value BACKUP_PASSPHRASE)"
  remote="$(env_value BACKUP_REMOTE)"
  PING_URL="$(env_value BACKUP_PING_URL)"
  dir="$(env_value BACKUP_DIR)"; dir="${dir:-/opt/bva-respaldos}"
  remote_days="$(env_value BACKUP_REMOTE_DAYS)"; remote_days="${remote_days:-30}"
  project="${COMPOSE_PROJECT_NAME:-$(basename "$APP_DIR" | tr '[:upper:]' '[:lower:]')}"
  [[ ${#passphrase} -ge 20 ]] || fail "BACKUP_PASSPHRASE falta o tiene menos de 20 caracteres (openssl rand -base64 32)."
  command -v openssl >/dev/null || fail "Falta openssl."

  ping_monitor "/start"
  stamp="$(date +%F-%H%M)"
  mkdir -p "$dir"
  WORK="$(mktemp -d)"
  local work="$WORK"
  # WORK es global: la trampa corre al salir del script, cuando las variables locales ya no existen.
  trap 'rm -rf "$WORK"' EXIT

  log "MySQL"
  compose exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysqldump -uroot --single-transaction --routines --triggers --no-tablespaces --databases "$MYSQL_DATABASE"' \
    | gzip > "$work/bva.sql.gz" || fail "Falló mysqldump."
  # Un volcado correcto termina con esta línea; si no está, quedó cortado.
  gzip -dc "$work/bva.sql.gz" | tail -n 1 | grep -q 'Dump completed' || fail "El volcado de MySQL quedó incompleto."

  log "Volúmenes"
  tar_volume "$project" files-data "$work/files.tar.gz"
  tar_volume "$project" n8n-data "$work/n8n-data.tar.gz"
  tar_volume "$project" waha-sessions "$work/waha.tar.gz"
  cp deploy/.env "$work/env"
  git rev-parse HEAD > "$work/REVISION"

  log "Cifrando"
  bundle="$dir/bva-$stamp.tar.enc"
  tar -C "$work" -cf - . | BACKUP_PASSPHRASE="$passphrase" openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt -pass env:BACKUP_PASSPHRASE -out "$bundle" \
    || fail "Falló el cifrado."
  (cd "$dir" && sha256sum "$(basename "$bundle")" > "$(basename "$bundle").sha256")
  echo "Paquete: $bundle ($(du -h "$bundle" | cut -f1))"
  find "$dir" -name 'bva-*.tar.enc*' -mtime +7 -delete

  if [[ -n "$remote" ]]; then
    log "Copiando fuera del VPS: $remote"
    command -v rclone >/dev/null || fail "BACKUP_REMOTE está definido pero falta rclone (sudo apt install rclone; rclone config)."
    rclone copy "$bundle" "$remote" && rclone copy "$bundle.sha256" "$remote" || fail "Falló la copia a $remote."
    rclone delete --min-age "${remote_days}d" "$remote" || echo "AVISO: no se pudieron borrar los respaldos remotos viejos." >&2
  else
    echo "AVISO: sin BACKUP_REMOTE el respaldo queda solo en este VPS: si el servidor se pierde, se pierde también." >&2
  fi

  ping_monitor ""
  log "Respaldo terminado"
}

PING_URL=""
WORK=""
log() { printf '\n==> %s\n' "$*"; }
env_value() { grep -E "^$1=" deploy/.env | tail -n 1 | cut -d= -f2- || true; }
compose() { docker compose --env-file deploy/.env "$@"; }
ping_monitor() { [[ -n "$PING_URL" ]] && curl -fsS -m 10 --retry 3 "$PING_URL$1" >/dev/null 2>&1 || true; }
fail() {
  printf '[ERROR] %s\n' "$*" >&2
  ping_monitor "/fail"
  exit 1
}

# Copia de un volumen de compose con un contenedor de solo lectura.
tar_volume() {
  local project="$1" volume="$2" out="$3" name
  name="$(docker volume ls -q --filter "label=com.docker.compose.project=$project" --filter "label=com.docker.compose.volume=$volume" | head -n 1)"
  [[ -n "$name" ]] || fail "No existe el volumen $volume del proyecto $project."
  docker run --rm -v "$name:/v:ro" alpine:3 tar -czf - -C /v . > "$out" || fail "Falló la copia del volumen $volume."
}

main "$@"
