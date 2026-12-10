#!/usr/bin/env bash
# Crea deploy/.env a partir de deploy/.env.example con el dominio indicado y secretos nuevos.
#
# Uso (en el VPS, dentro de /opt/bva):
#   bash deploy/generar-env.sh <dominio> [correo-del-equipo]
#   bash deploy/generar-env.sh bva.cr equipo@bva.cr
#
# - Reemplaza bva.cr por <dominio> (CORS_ORIGIN, VITE_SITE_URL, N8N_PUBLIC_URL, MAIL_FROM…) y fija APP_URL.
# - Genera con openssl un secreto distinto para JWT_SECRET, TRACKING_SECRET, N8N_WEBHOOK_SECRET,
#   N8N_ENCRYPTION_KEY, DB_PASSWORD, MYSQL_ROOT_PASSWORD, WAHA_WEBHOOK_SECRET y WAHA_API_KEY (64 caracteres hex: cumple los mínimos de
#   bva-backend/src/config/env.ts, 32 para JWT/TRACKING y 24 para N8N_WEBHOOK_SECRET, y no tiene
#   caracteres que rompan el .env ni el compose).
# - Si deploy/.env ya existe NO lo toca (idempotente). Deja el archivo con permisos 600.
# Este script no contiene secretos: los crea en el servidor y nunca los imprime.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
EXAMPLE="$SCRIPT_DIR/.env.example"
TARGET="$SCRIPT_DIR/.env"

die() { printf '[ERROR] %s\n' "$*" >&2; exit 1; }

DOMAIN="${1:-}"
TEAM_EMAIL="${2:-}"
[[ -n "$DOMAIN" ]] || die "Falta el dominio. Uso: bash deploy/generar-env.sh <dominio> [correo-del-equipo]"
DOMAIN="${DOMAIN,,}"
DOMAIN="${DOMAIN#https://}"; DOMAIN="${DOMAIN#http://}"; DOMAIN="${DOMAIN%%/*}"
# Solo letras, números, guiones y puntos: así es seguro usarlo dentro de sed.
[[ "$DOMAIN" =~ ^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$ ]] || die "Dominio no válido: $DOMAIN"
if [[ -n "$TEAM_EMAIL" && ! "$TEAM_EMAIL" =~ ^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$ ]]; then
  die "Correo no válido: $TEAM_EMAIL"
fi

if [[ -e "$TARGET" ]]; then
  echo "[AVISO] $TARGET ya existe: no se sobrescribe (los secretos actuales protegen la base y n8n)."
  echo "        Si de verdad quiere empezar de cero, muévalo antes:  mv $TARGET $TARGET.bak"
  exit 0
fi
[[ -f "$EXAMPLE" ]] || die "No se encuentra $EXAMPLE"
command -v openssl >/dev/null || die "Falta openssl (sudo apt-get install -y openssl)"

umask 077
TMP="$(mktemp "$SCRIPT_DIR/.env.tmp.XXXXXX")"
trap 'rm -f "$TMP"' EXIT

# Dominio de ejemplo → dominio real (también los comentarios, para que no confundan).
sed "s/bva\.cr/${DOMAIN}/g" "$EXAMPLE" > "$TMP"

# Fija KEY=VALUE: reemplaza la línea si existe; si no, la agrega al final.
set_var() {
  local key="$1" value="$2" out
  out="$(mktemp "$SCRIPT_DIR/.env.tmp.XXXXXX")"
  KEY="$key" VALUE="$value" awk '
    BEGIN { k = ENVIRON["KEY"]; v = ENVIRON["VALUE"]; done = 0 }
    index($0, k "=") == 1 { print k "=" v; done = 1; next }
    { print }
    END { if (!done) print k "=" v }
  ' "$TMP" > "$out"
  mv "$out" "$TMP"
}

secret() { openssl rand -hex 32; }

for key in JWT_SECRET TRACKING_SECRET MFA_ENCRYPTION_KEY N8N_WEBHOOK_SECRET N8N_ENCRYPTION_KEY DB_PASSWORD MYSQL_ROOT_PASSWORD WAHA_WEBHOOK_SECRET WAHA_API_KEY BACKUP_PASSPHRASE; do
  set_var "$key" "$(secret)"
done

# Enlaces de los correos (recuperar contraseña…). Sin APP_URL la API usaría el primer CORS_ORIGIN.
set_var APP_URL "https://${DOMAIN}"
if [[ -n "$TEAM_EMAIL" ]]; then set_var BVA_TEAM_EMAIL "$TEAM_EMAIL"; fi

# Comprobación: los secretos quedaron distintos entre sí.
dups="$(grep -E '^(JWT_SECRET|TRACKING_SECRET|MFA_ENCRYPTION_KEY|N8N_WEBHOOK_SECRET|N8N_ENCRYPTION_KEY|DB_PASSWORD|MYSQL_ROOT_PASSWORD|WAHA_WEBHOOK_SECRET|WAHA_API_KEY|BACKUP_PASSPHRASE)=' "$TMP" \
  | cut -d= -f2- | sort | uniq -d)"
[[ -z "$dups" ]] || die "Se generaron secretos repetidos (no debería pasar). Vuelva a correr el script."

mv "$TMP" "$TARGET"
trap - EXIT
chmod 600 "$TARGET"
# Si se corrió con sudo, el archivo queda del usuario que lo pidió.
if [[ -n "${SUDO_USER:-}" ]]; then chown "$SUDO_USER:" "$TARGET"; fi

echo "Creado $TARGET (permisos 600) para el dominio ${DOMAIN}."
echo "Secretos generados: JWT_SECRET, TRACKING_SECRET, MFA_ENCRYPTION_KEY, N8N_WEBHOOK_SECRET, N8N_ENCRYPTION_KEY, DB_PASSWORD, MYSQL_ROOT_PASSWORD, WAHA_WEBHOOK_SECRET, WAHA_API_KEY, BACKUP_PASSPHRASE."
echo "Guarde una copia de deploy/.env en un gestor de contraseñas: sin N8N_ENCRYPTION_KEY no se recuperan las credenciales de n8n,"
echo "y sin MFA_ENCRYPTION_KEY los super administradores tendrían que configurar de nuevo su app autenticadora (admin mfa-reset)."
echo
echo "Variables VACÍAS que debe llenar a mano (nano $TARGET):"
awk -F= '/^[A-Z0-9_]+=[[:space:]]*$/ { print "  - " $1 }' "$TARGET"
cat <<'EOF'

Guía rápida:
  - BVA_TEAM_EMAIL: OBLIGATORIA (docker compose no arranca sin ella).
  - SMTP_HOST/SMTP_USER/SMTP_PASS: correo saliente (recuperar contraseña, avisos). Revise también MAIL_FROM.
  - AGENTS_LLM_API_KEY: llave de la IA (sin ella la API arranca y los agentes responden 503).
  - WAHA_SESSIONS: opcional; cada empresa conecta su número de WhatsApp desde /panel o /admin.
  - VITE_*: datos públicos y legales del sitio. Con Cloudflare Pages se ponen en el panel de Pages.
EOF
