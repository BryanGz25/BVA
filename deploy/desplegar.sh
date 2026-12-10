#!/usr/bin/env bash
# Despliegue (o actualización) de BVA en el VPS: revisión exacta, imágenes, migraciones y arranque.
#
# Uso (como el usuario de despliegue, miembro del grupo docker):
#   cd /opt/bva && bash deploy/desplegar.sh                 # lo último de origin/main
#   cd /opt/bva && bash deploy/desplegar.sh v1.4.0          # un tag, un commit o una rama
#   cd /opt/bva && bash deploy/desplegar.sh --revertir      # vuelve a la revisión anterior
#   cd /opt/bva && bash deploy/desplegar.sh --historial     # qué se desplegó y cuándo
#
# El código queda en la revisión pedida (HEAD separado), no en "lo último de la rama": así se sabe qué
# corre y se puede volver atrás. Cada despliegue correcto queda en deploy/.despliegues.
#
# Variables opcionales:
#   BVA_BRANCH   rama por defecto (main)
#   HEALTH_URL   (por defecto http://127.0.0.1:4000/api/health/ready)
#   HEALTH_TRIES (por defecto 30 intentos, cada 5 s)
#   En deploy/.env:
#   PAGES_DEPLOY_HOOK  URL del deploy hook de Cloudflare Pages. Si está, el sitio se publica DESPUÉS de
#                      que la API responde, y solo cuando se desplegó la punta de la rama (el hook
#                      construye la rama, no una revisión).
#
# Es idempotente: volver a correrlo solo reconstruye lo que cambió y reinicia lo necesario.
#
# Todo va dentro de main(): bash lee el archivo completo antes de empezar, así el checkout (que puede
# cambiar este mismo script) no altera la ejecución en curso.
set -euo pipefail

main() {
  local SCRIPT_DIR APP_DIR
  SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  APP_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
  local ENV_FILE="deploy/.env"
  local HISTORY="deploy/.despliegues"
  local BRANCH="${BVA_BRANCH:-main}"
  local HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:4000/api/health/ready}"
  local HEALTH_TRIES="${HEALTH_TRIES:-30}"

  cd "$APP_DIR"

  if [[ "${1:-}" == "--historial" ]]; then
    [[ -f "$HISTORY" ]] && column -t -s $'\t' "$HISTORY" || echo "Aún no hay despliegues registrados."
    return 0
  fi

  [[ -f "$ENV_FILE" ]] || die "Falta $ENV_FILE. Créelo con: bash deploy/generar-env.sh <dominio> [correo]"
  command -v docker >/dev/null || die "Docker no está instalado (corra deploy/setup-vps.sh)."
  docker info >/dev/null 2>&1 || die "Sin acceso a Docker. ¿Volvió a entrar por SSH tras agregarse al grupo docker?"

  # Llave del segundo factor: las versiones nuevas la exigen en producción. Si falta, se genera una. Es
  # seguro porque todavía no hay secretos cifrados con otra llave. Respalde deploy/.env: sin ella, cada
  # super administrador tendría que configurar de nuevo su app autenticadora (admin mfa-reset).
  if ! grep -qE '^MFA_ENCRYPTION_KEY=.{32,}' "$ENV_FILE"; then
    command -v openssl >/dev/null || die "Falta MFA_ENCRYPTION_KEY en $ENV_FILE y no hay openssl para generarla (openssl rand -hex 32)."
    sed -i '/^MFA_ENCRYPTION_KEY=/d' "$ENV_FILE"
    printf 'MFA_ENCRYPTION_KEY=%s\n' "$(openssl rand -hex 32)" >> "$ENV_FILE"
    log "Se generó MFA_ENCRYPTION_KEY en $ENV_FILE: guarde una copia de ese archivo"
  fi

  # Cambios sin commit en el servidor: se detiene en vez de pisarlos (deploy/.env y el historial no cuentan).
  if [[ -n "$(git status --porcelain --untracked-files=no)" ]]; then
    git status --short --untracked-files=no >&2
    die "Hay cambios locales en $APP_DIR. Guárdelos o descártelos antes de desplegar."
  fi

  log "Código: git fetch"
  git fetch --tags --prune origin

  local previous target label
  previous="$(git rev-parse HEAD)"
  if [[ "${1:-}" == "--revertir" ]]; then
    # El historial funciona como pila: cada despliegue apila su revisión y cada reversión desapila la
    # actual. El destino es la última revisión apilada distinta de la actual, así dos reversiones
    # seguidas retroceden dos pasos en vez de ir y volver.
    [[ -f "$HISTORY" ]] || die "No hay historial de despliegues: indique la revisión (bash deploy/desplegar.sh <commit|tag>)."
    target="$(awk -F'\t' -v cur="$previous" '
      $3 == "reversión" { if (n > 0) n--; next }
      n == 0 || stack[n] != $2 { stack[++n] = $2 }
      END { for (i = n; i >= 1; i--) if (stack[i] != cur) { print stack[i]; exit } }' "$HISTORY")"
    [[ -n "$target" ]] || die "El historial no tiene una revisión anterior a $previous."
    label="reversión"
  else
    local wanted="${1:-origin/$BRANCH}"
    # Una rama sin prefijo se toma del remoto: "main" significa lo publicado, no la copia local.
    git show-ref --verify --quiet "refs/remotes/origin/$wanted" && wanted="origin/$wanted"
    target="$(git rev-parse --verify --quiet "$wanted^{commit}")" || die "No existe la revisión «$wanted»."
    label="${1:-origin/$BRANCH}"
  fi

  log "Revisión: $label → $(git log -1 --format='%h %s' "$target")"
  if [[ "$target" != "$previous" ]]; then
    echo "Antes: $(git log -1 --format='%h %s' "$previous")"
    git checkout --quiet --detach "$target"
  fi

  log "Construyendo imágenes"
  compose build

  log "Migraciones de la base de datos"
  # Levanta MySQL (si no estaba) y espera a que esté sano por el depends_on del compose.
  # No hay migraciones hacia atrás. Regla del equipo: una migración solo agrega (tablas, columnas,
  # valores de enum), así el código anterior sigue funcionando con el esquema nuevo al revertir.
  compose run --rm api node dist/scripts/migrate.js

  log "Arrancando servicios"
  compose up -d --remove-orphans

  log "Comprobando $HEALTH_URL"
  local i
  for ((i = 1; i <= HEALTH_TRIES; i++)); do
    if curl -fsS --max-time 5 "$HEALTH_URL" >/dev/null 2>&1; then
      echo "API lista (intento $i)."
      printf '%s\t%s\t%s\n' "$(date '+%F %T')" "$target" "$label" >> "$HISTORY"
      compose ps
      publish_site "$target" "$BRANCH"
      echo
      echo "Despliegue terminado en $(git log -1 --format='%h' "$target"). Compruebe también desde fuera: https://api.<dominio>/api/health/ready"
      echo "Para volver atrás: bash deploy/desplegar.sh --revertir"
      return 0
    fi
    echo "Intento $i/$HEALTH_TRIES: la API aún no responde; nuevo intento en 5 s…"
    sleep 5
  done

  printf '\n\033[1;31m[ERROR] La API no respondió en %s.\033[0m\n' "$HEALTH_URL" >&2
  compose ps >&2 || true
  echo "---- Últimos logs de la API ----" >&2
  compose logs --tail=150 api >&2 || true
  if [[ "$target" != "$previous" ]]; then
    echo >&2
    echo "La revisión anterior era $(git log -1 --format='%h' "$previous"). Para volver a ella: bash deploy/desplegar.sh $previous" >&2
  fi
  echo "El sitio NO se publicó: sigue la versión anterior en Cloudflare Pages." >&2
  return 1
}

log() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }
die() { printf '\n\033[1;31m[ERROR] %s\033[0m\n' "$*" >&2; exit 1; }
compose() { docker compose --env-file deploy/.env "$@"; }

# Publica el sitio en Cloudflare Pages después de la API, para que nunca vaya por delante de ella.
publish_site() {
  local target="$1" branch="$2" hook
  hook="$(grep -E '^PAGES_DEPLOY_HOOK=' deploy/.env | cut -d= -f2- || true)"
  if [[ -z "$hook" ]]; then
    echo "Sitio: sin PAGES_DEPLOY_HOOK. Si Pages publica solo, revise que la API ya esté arriba (este paso)."
    return 0
  fi
  if [[ "$target" != "$(git rev-parse "origin/$branch")" ]]; then
    echo "Sitio: no se publica. Esta revisión no es la punta de origin/$branch y el hook construye la rama."
    echo "       Si revirtió, vuelva también el sitio: Cloudflare Pages → Deployments → el anterior → Rollback."
    return 0
  fi
  log "Publicando el sitio en Cloudflare Pages"
  curl -fsS -X POST --max-time 15 "$hook" >/dev/null && echo "Build del sitio solicitado." \
    || echo "AVISO: el deploy hook de Pages falló. Publique el sitio a mano desde el panel." >&2
}

main "$@"
