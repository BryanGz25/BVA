#!/usr/bin/env bash
# Despliegue (o actualización) de BVA en el VPS: código nuevo, imágenes, migraciones y arranque.
#
# Uso (como el usuario de despliegue, miembro del grupo docker):
#   cd /opt/bva && bash deploy/desplegar.sh
#
# Variables opcionales:
#   HEALTH_URL   (por defecto http://127.0.0.1:4000/api/health/ready)
#   HEALTH_TRIES (por defecto 30 intentos, cada 5 s)
#
# Es idempotente: volver a correrlo solo reconstruye lo que cambió y reinicia lo necesario.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
ENV_FILE="deploy/.env"
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:4000/api/health/ready}"
HEALTH_TRIES="${HEALTH_TRIES:-30}"

log() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }
die() { printf '\n\033[1;31m[ERROR] %s\033[0m\n' "$*" >&2; exit 1; }

cd "$APP_DIR"
[[ -f "$ENV_FILE" ]] || die "Falta $ENV_FILE. Créelo con: bash deploy/generar-env.sh <dominio> [correo]"
command -v docker >/dev/null || die "Docker no está instalado (corra deploy/setup-vps.sh)."
docker info >/dev/null 2>&1 || die "Sin acceso a Docker. ¿Volvió a entrar por SSH tras agregarse al grupo docker?"

compose() { docker compose --env-file "$ENV_FILE" "$@"; }

# Llave del segundo factor: las versiones nuevas la exigen en producción. Si falta, se genera una. Es
# seguro porque todavía no hay secretos cifrados con otra llave. Respalde deploy/.env: sin ella, cada
# super administrador tendría que configurar de nuevo su app autenticadora (admin mfa-reset).
if ! grep -qE '^MFA_ENCRYPTION_KEY=.{32,}' "$ENV_FILE"; then
  command -v openssl >/dev/null || die "Falta MFA_ENCRYPTION_KEY en $ENV_FILE y no hay openssl para generarla (openssl rand -hex 32)."
  sed -i '/^MFA_ENCRYPTION_KEY=/d' "$ENV_FILE"
  printf 'MFA_ENCRYPTION_KEY=%s\n' "$(openssl rand -hex 32)" >> "$ENV_FILE"
  log "Se generó MFA_ENCRYPTION_KEY en $ENV_FILE: guarde una copia de ese archivo"
fi

log "Código: git pull"
# --ff-only: si hay cambios locales o historias divergentes, se detiene en vez de mezclar.
git pull --ff-only

log "Construyendo imágenes"
compose build

log "Migraciones de la base de datos"
# Levanta MySQL (si no estaba) y espera a que esté sano por el depends_on del compose.
compose run --rm api node dist/scripts/migrate.js

log "Arrancando servicios"
compose up -d --remove-orphans

log "Comprobando $HEALTH_URL"
for ((i = 1; i <= HEALTH_TRIES; i++)); do
  if curl -fsS --max-time 5 "$HEALTH_URL" >/dev/null 2>&1; then
    echo "API lista (intento $i)."
    compose ps
    echo
    echo "Despliegue terminado. Compruebe también desde fuera: https://api.<dominio>/api/health/ready"
    exit 0
  fi
  echo "Intento $i/$HEALTH_TRIES: la API aún no responde; nuevo intento en 5 s…"
  sleep 5
done

printf '\n\033[1;31m[ERROR] La API no respondió en %s.\033[0m\n' "$HEALTH_URL" >&2
compose ps >&2 || true
echo "---- Últimos logs de la API ----" >&2
compose logs --tail=150 api >&2 || true
exit 1
