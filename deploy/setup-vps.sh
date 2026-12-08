#!/usr/bin/env bash
# Preparación inicial del VPS (Contabo u otro proveedor, Ubuntu 24.04) para BVA.
#
# Uso (como root, en el VPS recién creado). El repositorio es privado: copie el script desde su PC con
#   scp deploy/setup-vps.sh root@<IP-del-VPS>:/root/      (en imágenes con usuario "ubuntu": ubuntu@<IP> y sudo)
#   ssh root@<IP-del-VPS>   y luego:   bash /root/setup-vps.sh [usuario] [rama]   # por defecto "bva" y "main"
# La primera vez crea una llave de despliegue (solo lectura) y le muestra la parte pública para
# agregarla en GitHub → Settings → Deploy keys. Después vuelva a correr el script: clona el código.
#
# Variables opcionales:
#   BVA_SKIP_SSH_HARDENING=1   no toca la configuración de SSH (útil si algo sale mal).
#
# Es idempotente: se puede correr dos veces sin romper nada.
# No contiene secretos: los secretos se generan después con deploy/generar-env.sh.
set -euo pipefail

BVA_USER="${1:-bva}"
BVA_BRANCH="${2:-main}"
# Por SSH con una llave de despliegue: el repositorio es privado.
REPO_URL="git@github.com:BryanGz25/BVA.git"
APP_DIR="/opt/bva"

log()  { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }
warn() { printf '\n\033[1;33m[AVISO] %s\033[0m\n' "$*" >&2; }
die()  { printf '\n\033[1;31m[ERROR] %s\033[0m\n' "$*" >&2; exit 1; }

[[ "$(id -u)" -eq 0 ]] || die "Corra este script como root (sudo bash $0)."
[[ "$BVA_USER" =~ ^[a-z_][a-z0-9_-]{0,31}$ ]] || die "Nombre de usuario no válido: $BVA_USER"
# shellcheck disable=SC1091
. /etc/os-release
[[ "${ID:-}" == "ubuntu" ]] || die "Este script es para Ubuntu (detectado: ${ID:-desconocido})."
[[ "${VERSION_ID:-}" == "24.04" ]] || warn "Probado para Ubuntu 24.04; detectado ${VERSION_ID:-?}. Se continúa."

export DEBIAN_FRONTEND=noninteractive
APT_OPTS=(-y -o Dpkg::Options::=--force-confdef -o Dpkg::Options::=--force-confold)

# ---------------------------------------------------------------------------
# 1. Sistema al día y actualizaciones de seguridad automáticas
# ---------------------------------------------------------------------------
log "Actualizando el sistema"
apt-get update
apt-get "${APT_OPTS[@]}" upgrade
apt-get "${APT_OPTS[@]}" install \
  ca-certificates curl gnupg git openssl ufw fail2ban python3-systemd \
  unattended-upgrades apt-transport-https debian-keyring debian-archive-keyring

log "Activando unattended-upgrades (parches de seguridad automáticos)"
cat > /etc/apt/apt.conf.d/20auto-upgrades <<'EOF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
APT::Periodic::AutocleanInterval "7";
EOF
systemctl enable --now unattended-upgrades

# ---------------------------------------------------------------------------
# 2. Usuario no root con sudo y las llaves SSH existentes
# ---------------------------------------------------------------------------
log "Usuario $BVA_USER"
if id -u "$BVA_USER" >/dev/null 2>&1; then
  echo "El usuario $BVA_USER ya existe."
else
  # Sin contraseña: solo entra con llave SSH.
  adduser --disabled-password --gecos "" "$BVA_USER"
fi
usermod -aG sudo "$BVA_USER"
# Como el usuario no tiene contraseña, sudo no debe pedirla (igual que el usuario por defecto de las imágenes cloud).
SUDOERS_FILE="/etc/sudoers.d/90-${BVA_USER}"
echo "${BVA_USER} ALL=(ALL) NOPASSWD:ALL" > "${SUDOERS_FILE}.tmp"
chmod 440 "${SUDOERS_FILE}.tmp"
visudo -cf "${SUDOERS_FILE}.tmp" >/dev/null || die "La regla de sudoers no es válida."
mv "${SUDOERS_FILE}.tmp" "$SUDOERS_FILE"

USER_HOME="$(getent passwd "$BVA_USER" | cut -d: -f6)"
SSH_DIR="$USER_HOME/.ssh"
AUTH_KEYS="$SSH_DIR/authorized_keys"
install -d -m 700 -o "$BVA_USER" -g "$BVA_USER" "$SSH_DIR"
touch "$AUTH_KEYS"

# Llaves de root y del usuario por defecto de la imagen (algunos proveedores crean "ubuntu"; Contabo usa root o "admin").
# En las imágenes cloud, /root/.ssh/authorized_keys suele llevar delante
# command="echo 'Please login as the user ubuntu'...": se quitan esas opciones y se copia solo la llave.
KEY_RE='(ssh-(rsa|ed25519|dss)|ecdsa-sha2-nistp[0-9]+|sk-(ssh-ed25519|ecdsa-sha2-nistp256)@openssh\.com) [A-Za-z0-9+/=]+( .*)?$'
TMP_KEYS="$(mktemp)"
trap 'rm -f "$TMP_KEYS"' EXIT
cat "$AUTH_KEYS" > "$TMP_KEYS"
for src in /root/.ssh/authorized_keys /home/ubuntu/.ssh/authorized_keys ${SUDO_USER:+"/home/$SUDO_USER/.ssh/authorized_keys"}; do
  if [[ -f "$src" && "$src" != "$AUTH_KEYS" ]]; then
    grep -oE "$KEY_RE" "$src" >> "$TMP_KEYS" || true
  fi
done
# Sin duplicados (conserva el orden).
awk 'NF && !seen[$0]++' "$TMP_KEYS" > "$AUTH_KEYS"
chown "$BVA_USER:$BVA_USER" "$AUTH_KEYS"
chmod 600 "$AUTH_KEYS"

# ---------------------------------------------------------------------------
# 3. Endurecer SSH, solo si el usuario ya tiene una llave válida
# ---------------------------------------------------------------------------
HARDEN_FILE="/etc/ssh/sshd_config.d/00-bva-hardening.conf"
if [[ "${BVA_SKIP_SSH_HARDENING:-0}" == "1" ]]; then
  warn "BVA_SKIP_SSH_HARDENING=1: no se cambia la configuración de SSH."
elif ssh-keygen -l -f "$AUTH_KEYS" >/dev/null 2>&1; then
  log "Endureciendo SSH (sin contraseñas y sin login de root)"
  # El prefijo 00- hace que gane sobre 50-cloud-init.conf: sshd usa el primer valor que lee.
  cat > "$HARDEN_FILE" <<'EOF'
# Generado por deploy/setup-vps.sh
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
EOF
  sshd -t || { rm -f "$HARDEN_FILE"; die "La configuración de SSH no es válida; se deshizo el cambio."; }
  systemctl reload ssh 2>/dev/null || systemctl restart ssh
  warn "SSH ya NO acepta contraseñas ni el login de root.
  ANTES de cerrar esta sesión, abra OTRA terminal y compruebe:  ssh ${BVA_USER}@<IP-del-VPS>
  Si no entra, desde esta sesión borre $HARDEN_FILE y corra: systemctl reload ssh"
else
  warn "El usuario $BVA_USER NO tiene ninguna llave SSH válida en $AUTH_KEYS.
  NO se endureció SSH para no dejarlo fuera del servidor.
  Agregue su llave pública a ese archivo y vuelva a correr este script."
fi

# ---------------------------------------------------------------------------
# 4. Firewall (UFW) y fail2ban
# ---------------------------------------------------------------------------
log "Firewall UFW: solo 22, 80 y 443"
# MySQL (3306), la API (4000) y n8n (5678) quedan cerrados: docker-compose.yml los publica
# solo en 127.0.0.1 (Docker se salta UFW con los puertos publicados en 0.0.0.0, por eso importa).
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable
ufw status verbose

log "fail2ban para SSH"
cat > /etc/fail2ban/jail.d/bva-sshd.local <<'EOF'
# Generado por deploy/setup-vps.sh
[sshd]
enabled  = true
backend  = systemd
maxretry = 5
findtime = 10m
bantime  = 1h
EOF
systemctl enable fail2ban
systemctl restart fail2ban

# ---------------------------------------------------------------------------
# 5. Swap de 2 GB
# ---------------------------------------------------------------------------
log "Swap"
if [[ -n "$(swapon --show --noheadings)" ]]; then
  echo "Ya hay swap activa:"; swapon --show
else
  if [[ ! -f /swapfile ]]; then
    fallocate -l 2G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048
    chmod 600 /swapfile
    mkswap /swapfile
  fi
  swapon /swapfile
  grep -qE '^/swapfile\s' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi
echo 'vm.swappiness=10' > /etc/sysctl.d/90-bva-swap.conf
sysctl -q -p /etc/sysctl.d/90-bva-swap.conf

# ---------------------------------------------------------------------------
# 6. Docker Engine + plugin compose (repositorio oficial)
#    https://docs.docker.com/engine/install/ubuntu/
# ---------------------------------------------------------------------------
log "Docker Engine"
# Paquetes no oficiales que chocan con los de Docker (si están).
for pkg in docker.io docker-doc docker-compose docker-compose-v2 podman-docker containerd runc; do
  if dpkg -s "$pkg" >/dev/null 2>&1; then apt-get "${APT_OPTS[@]}" remove "$pkg"; fi
done
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc
cat > /etc/apt/sources.list.d/docker.sources <<EOF
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: ${UBUNTU_CODENAME:-$VERSION_CODENAME}
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF
apt-get update
apt-get "${APT_OPTS[@]}" install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
systemctl enable --now docker
usermod -aG docker "$BVA_USER"
docker --version
docker compose version

# ---------------------------------------------------------------------------
# 7. Caddy (repositorio oficial, versión estable)
#    https://caddyserver.com/docs/install#debian-ubuntu-raspbian
# ---------------------------------------------------------------------------
log "Caddy"
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' \
  | gpg --batch --yes --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' \
  > /etc/apt/sources.list.d/caddy-stable.list
chmod o+r /usr/share/keyrings/caddy-stable-archive-keyring.gpg
chmod o+r /etc/apt/sources.list.d/caddy-stable.list
apt-get update
apt-get "${APT_OPTS[@]}" install caddy
systemctl enable caddy
caddy version

# ---------------------------------------------------------------------------
# 8. Código en /opt/bva
# ---------------------------------------------------------------------------
log "Repositorio en $APP_DIR"
BVA_HOME="$(getent passwd "$BVA_USER" | cut -d: -f6)"
DEPLOY_KEY="$BVA_HOME/.ssh/bva_deploy"
if [[ -d "$APP_DIR/.git" ]]; then
  echo "$APP_DIR ya existe; no se clona de nuevo (use deploy/desplegar.sh para actualizar)."
else
  # Llave de despliegue del usuario de la app (solo lectura en GitHub), usada solo para github.com.
  install -d -m 700 -o "$BVA_USER" -g "$BVA_USER" "$BVA_HOME/.ssh"
  if [[ ! -f "$DEPLOY_KEY" ]]; then
    sudo -u "$BVA_USER" ssh-keygen -t ed25519 -N '' -C "bva-deploy@$(hostname)" -f "$DEPLOY_KEY" >/dev/null
  fi
  if ! grep -q '^Host github.com' "$BVA_HOME/.ssh/config" 2>/dev/null; then
    printf 'Host github.com\n  IdentityFile %s\n  IdentitiesOnly yes\n' "$DEPLOY_KEY" >> "$BVA_HOME/.ssh/config"
    chown "$BVA_USER:$BVA_USER" "$BVA_HOME/.ssh/config"; chmod 600 "$BVA_HOME/.ssh/config"
  fi
  sudo -u "$BVA_USER" sh -c 'ssh-keyscan -t ed25519 github.com >> ~/.ssh/known_hosts 2>/dev/null; sort -u -o ~/.ssh/known_hosts ~/.ssh/known_hosts'

  install -d -o "$BVA_USER" -g "$BVA_USER" "$APP_DIR"
  if ! sudo -u "$BVA_USER" git clone --branch "$BVA_BRANCH" "$REPO_URL" "$APP_DIR"; then
    rmdir "$APP_DIR" 2>/dev/null || true
    cat <<EOF

=====================================================================
 Falta autorizar este servidor en GitHub (el repositorio es privado).
 1. En GitHub: BryanGz25/BVA → Settings → Deploy keys → Add deploy key
    Título: VPS BVA · Llave (no marque "Allow write access"):

$(cat "$DEPLOY_KEY.pub")

 2. Vuelva a correr:  sudo bash $0 ${BVA_USER} ${BVA_BRANCH}
=====================================================================
EOF
    exit 1
  fi
fi
chown -R "$BVA_USER:$BVA_USER" "$APP_DIR"

# ---------------------------------------------------------------------------
# Siguientes pasos
# ---------------------------------------------------------------------------
cat <<EOF

=====================================================================
 VPS listo. Siguientes pasos (entre como ${BVA_USER}, no como root):
=====================================================================
 0. En OTRA terminal compruebe que entra:  ssh ${BVA_USER}@<IP-del-VPS>
    (el grupo docker se aplica al volver a entrar).
 1. Genere el .env con secretos nuevos (cambie bva.cr por su dominio):
      cd ${APP_DIR} && bash deploy/generar-env.sh bva.cr equipo@bva.cr
    y llene a mano las variables vacías que el script lista (SMTP, IA…).
 2. Caddy (HTTPS para api.<dominio> y n8n.<dominio>):
      sudo cp ${APP_DIR}/deploy/Caddyfile.example /etc/caddy/Caddyfile
      sudo mkdir -p /etc/systemd/system/caddy.service.d
      printf '[Service]\nEnvironment=BVA_DOMAIN=bva.cr\n' | sudo tee /etc/systemd/system/caddy.service.d/bva.conf
      sudo systemctl daemon-reload && sudo systemctl restart caddy
 3. En Cloudflare: registros A "api" y "n8n" hacia la IP del VPS (nube naranja)
    y SSL/TLS en modo "Full (strict)".
 4. Despliegue:  cd ${APP_DIR} && bash deploy/desplegar.sh
 5. Cree el superadmin:
      docker compose --env-file deploy/.env exec -e ADMIN_PASSWORD='…' api node dist/scripts/admin.js create correo@bva.cr "Nombre"
 Detalle completo en docs/despliegue.md.
EOF
