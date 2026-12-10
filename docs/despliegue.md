# Despliegue de BVA

## Arquitectura en producción (publicada el 7 de diciembre de 2026)

```
Visitante → Cloudflare (DNS + HTTPS)
  ├─ bvabusinessolution.com, www  → Cloudflare Pages (sitio Angular)
  ├─ api.bvabusinessolution.com   → VPS Contabo → Caddy → API (127.0.0.1:4000) → MySQL
  └─ n8n.bvabusinessolution.com   → VPS Contabo → Caddy → n8n (127.0.0.1:5678)
```

- Sitio: https://bvabusinessolution.com
- API: https://api.bvabusinessolution.com/api (comprobación: `/api/health/ready`)
- VPS: Contabo Cloud VPS 6 (12 GB, Ubuntu 24.04, St. Louis, EE. UU.). Dominio registrado en Hostinger, con DNS en Cloudflare.

El paso a paso de lo que se hizo, con costos, está en [`guia-contabo-cloudflare.md`](guia-contabo-cloudflare.md).
En los ejemplos de abajo, `bva.cr` representa cualquier dominio.

La cookie de sesión funciona porque el sitio y `api.<dominio>` son el mismo sitio: no hay que tocarla.

**Scripts del VPS (Ubuntu 24.04), en orden de uso.** Todos reciben el dominio como parámetro y se pueden repetir:
1. `sudo bash deploy/setup-vps.sh [usuario] [rama]` (como root; cópielo antes con `scp`, el repositorio es privado):
   la primera vez muestra una llave de despliegue para GitHub → Settings → Deploy keys; luego se corre otra vez. Deja el sistema al día, usuario con llave SSH,
   SSH endurecido, UFW (22/80/443), fail2ban, swap, Docker, Caddy y el repositorio en `/opt/bva`.
2. `bash deploy/generar-env.sh <dominio> [correo-del-equipo]`: crea `deploy/.env` con secretos nuevos (no
   sobrescribe uno existente) y lista lo que falta llenar a mano.
3. `deploy/Caddyfile.example` → `/etc/caddy/Caddyfile`, con `BVA_DOMAIN` (instrucciones dentro del archivo).
   En Cloudflare, SSL/TLS en modo "Full (strict)".
4. `bash deploy/desplegar.sh [revisión]` (en `/opt/bva`, también para cada actualización): fija el código en
   una revisión exacta, build, migraciones, `up -d`, comprobación de `/api/health/ready` y, si la API respondió,
   publica el sitio. Ver «Actualizar y revertir» abajo.
5. `bash deploy/respaldar.sh` con cron diario: respaldo completo, cifrado y fuera del VPS. Ver «Respaldos y recuperación».

**1. Sitio en Cloudflare Pages.** Conecte el repositorio de GitHub. Carpeta raíz `bva-frontend`, comando
`npm run build`, salida `dist`. Variables: `NODE_VERSION=24`, `VITE_SITE_URL=https://bva.cr`,
`VITE_API_URL=https://api.bva.cr/api`, `VITE_CONTACT_EMAIL`, `VITE_CONTACT_WHATSAPP` y los cuatro `VITE_LEGAL_*`.
Sin `VITE_API_URL`, el login pediría `/api` a Pages y recibiría el HTML del sitio. El build agrega
`api.bva.cr` a `connect-src` solo. En las vistas previas `*.pages.dev` el login no funciona (no está en `CORS_ORIGIN`).

**2. VPS (Contabo, región EE. UU.).** Los scripts de arriba lo hacen todo. A mano sería: instalar Docker, clonar el repositorio y luego:

```bash
cp deploy/.env.example deploy/.env       # y llene los valores y secretos nuevos
export COMPOSE_ENV_FILES=deploy/.env     # así todos los comandos de compose leen el .env
docker compose run --rm api node dist/scripts/migrate.js
docker compose up -d --build             # MySQL, API, n8n y respaldo (sin el sitio: va en Pages)
docker compose exec -e ADMIN_PASSWORD='…' api node dist/scripts/admin.js create correo@bva.cr "Nombre"
```

Caddy (`/etc/caddy/Caddyfile`), con `TRUST_PROXY=2` (Cloudflare + Caddy):

```
api.bva.cr {
  reverse_proxy 127.0.0.1:4000
}
n8n.bva.cr {
  reverse_proxy 127.0.0.1:5678
}
```

**3. DNS en Cloudflare:** `api` y `n8n` como registros A hacia la IP del VPS. Compruebe
`https://api.bva.cr/api/health/ready`.

**4. Respaldos fuera del VPS:** `deploy/respaldar.sh` con cron (ver «Respaldos y recuperación» abajo).

## Actualizar y revertir

El sitio (Cloudflare Pages) y la API (VPS) se publican por separado. Si el sitio sale antes que la API, pide
rutas que la API aún no tiene: así ocurrió la caída de ingreso documentada. Para evitarlo, el sitio se publica
**después** de que la API nueva responde:

1. En Cloudflare Pages → Settings → Builds: **desactive los despliegues automáticos de la rama de producción**
   y cree un **Deploy hook**. Copie su URL en `deploy/.env` como `PAGES_DEPLOY_HOOK`.
2. Para publicar, en el VPS:
   ```bash
   cd /opt/bva
   bash deploy/desplegar.sh            # punta de origin/main
   bash deploy/desplegar.sh v1.4.0     # o un tag/commit exacto
   ```
   El script deja el código en esa revisión (HEAD separado, no "lo último de la rama"), construye, migra,
   arranca y espera `/api/health/ready`. Solo entonces llama al hook de Pages, y solo si la revisión es la
   punta de la rama, porque el hook construye la rama, no un commit. Si la API no responde, **no** publica el
   sitio e indica cómo volver a la revisión anterior.
3. Cada despliegue correcto queda en `deploy/.despliegues` (`bash deploy/desplegar.sh --historial`).

**Revertir:**

```bash
bash deploy/desplegar.sh --revertir   # vuelve a la revisión anterior del historial (repetible: retrocede otro paso)
```

Revierta también el sitio: Cloudflare Pages → Deployments → el despliegue anterior → **Rollback**. No hay
migraciones hacia atrás: por regla, una migración solo agrega (tablas, columnas, valores de enum), así el código
anterior funciona con el esquema nuevo. Una migración que borre o renombre se divide en dos versiones: primero el
código deja de usar la columna y después, en otra versión, se borra.

Ensayo (antes de salir a vender, y registre el resultado): despliegue una revisión, revierta con `--revertir`,
compruebe `/api/health/ready` y el ingreso, y vuelva con `bash deploy/desplegar.sh`.

> Revisiones anteriores al 10/12/2026 traen la versión vieja de `desplegar.sh` (`git pull`). Si revierte a una
> de ellas, para volver a avanzar corra antes `git checkout main`.

## Respaldos y recuperación

El servicio `backup` del compose guarda un volcado diario de MySQL **dentro del mismo VPS**: si el servidor se
pierde, se pierde con él. `deploy/respaldar.sh` hace el respaldo completo y lo saca del VPS:

- Qué guarda: MySQL (`mysqldump` consistente), archivos subidos (`files-data`), n8n (`n8n-data`: flujos y
  credenciales), sesiones de WhatsApp (`waha-sessions`), `deploy/.env` y la revisión desplegada.
- Cifrado AES-256 con `BACKUP_PASSPHRASE` (el paquete lleva todos los secretos). **Guarde esa clave también en el
  gestor de contraseñas del equipo**: sin ella el respaldo no sirve, y está dentro del VPS que se quiere proteger.
- Copia fuera del VPS con rclone (`BACKUP_REMOTE`, p. ej. Cloudflare R2: 10 GB gratis). Guarda 7 días en el VPS
  y 30 en el remoto.
- Alerta externa: con `BACKUP_PING_URL` (healthchecks.io, plan gratuito) el monitor recibe una señal al terminar
  bien y `/fail` si algo falla. Si no llega señal en 25 horas, avisa por correo: también detecta que el cron
  dejó de correr o que el VPS se cayó.

Instalación (una vez, en el VPS):

```bash
sudo apt install -y rclone && rclone config        # remoto "r2" tipo S3/Cloudflare, con un bucket bva-respaldos
nano deploy/.env                                    # BACKUP_PASSPHRASE (openssl rand -base64 32), BACKUP_REMOTE, BACKUP_PING_URL
bash deploy/respaldar.sh                            # primera corrida a mano
crontab -e                                          # y agregue:
30 3 * * * cd /opt/bva && bash deploy/respaldar.sh >> /opt/bva-respaldos/respaldo.log 2>&1
```

En healthchecks.io cree un check con período de 1 día y gracia de 1 hora, y ponga su URL en `BACKUP_PING_URL`.

**Prueba de restauración (mensual y antes de salir a vender).** Restaura en un MySQL temporal aislado, sin
tocar producción, revisa datos y volúmenes, y mide el tiempo:

```bash
bash deploy/probar-restauracion.sh r2:bva-respaldos/bva-2026-12-10-0330.tar.enc
```

Deja la evidencia en `deploy/.restauraciones` (fecha, paquete, segundos, tablas, empresas, usuarios, archivos).
Lo ideal es correrla desde otro equipo con Docker, para probar también que el paquete se descifra fuera del VPS.

**Recuperar BVA en otro servidor** (pérdida del VPS):

1. Nuevo VPS con `deploy/setup-vps.sh` (paso 1 de arriba). No corra `generar-env.sh`.
2. Baje y descifre el último paquete:
   ```bash
   cd ~ && rclone copy r2:bva-respaldos/<paquete>.tar.enc . && mkdir r && \
   openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -in <paquete>.tar.enc | tar -C r -xf -
   cp r/env /opt/bva/deploy/.env && cd /opt/bva && git checkout --detach "$(cat ~/r/REVISION)"
   ```
3. Cree los volúmenes vacíos y cargue los datos:
   ```bash
   docker compose --env-file deploy/.env up -d mysql
   gzip -dc ~/r/bva.sql.gz | docker compose --env-file deploy/.env exec -T mysql sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD"'
   for v in files-data:files n8n-data:n8n-data waha-sessions:waha; do
     docker run --rm -v "bva_${v%%:*}:/v" -v ~/r:/r:ro alpine:3 tar -xzf "/r/${v##*:}.tar.gz" -C /v
   done
   ```
4. `bash deploy/desplegar.sh "$(cat ~/r/REVISION)"`, apunte el DNS de `api` y `n8n` a la IP nueva y compruebe
   `/api/health/ready`, el ingreso y los flujos de n8n.

Tiempo de recuperación esperado: el de la prueba de restauración más el aprovisionamiento del VPS (unos 30 min).

Las secciones siguientes describen las dos opciones generales.

Hay dos caminos. Los dos dejan el sitio y la API **en el mismo dominio**, así la cookie de sesión funciona y la CSP queda en `connect-src 'self'`.

> Los Dockerfile y el `docker-compose.yml` no se han probado en esta máquina porque no tiene Docker. Hay que probarlos la primera vez en el servidor.

## Opción A: un VPS con Docker (recomendada para la entrega)

Sirve cualquier VPS con 2 GB de RAM (Hetzner, DigitalOcean, Contabo) y un dominio.

1. Instale Docker y Docker Compose en el servidor y clone el repositorio.
2. `cp deploy/.env.example deploy/.env` y complete los valores. Genere los secretos con:
   `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`
   Hace falta uno distinto para `JWT_SECRET`, `TRACKING_SECRET`, `MFA_ENCRYPTION_KEY`, `N8N_WEBHOOK_SECRET`, `N8N_ENCRYPTION_KEY` y las contraseñas de MySQL.
   (`deploy/generar-env.sh` los genera todos; `deploy/desplegar.sh` crea `MFA_ENCRYPTION_KEY` si falta en un servidor que ya existía.)
3. `docker compose --env-file deploy/.env --profile nginx up -d --build` (el perfil `nginx` incluye el sitio). Esto levanta:
   - MySQL.
   - La API.
   - El sitio con Nginx en `:8080`, que reenvía `/api` a la API.
   - n8n, solo en `127.0.0.1:5678`.
   - El respaldo diario de MySQL, con 14 días de retención. Los archivos subidos viven en el volumen `files-data`, que ese respaldo **no** incluye: `deploy/respaldar.sh` los respalda todos fuera del VPS.
4. Aplique las migraciones y cree el superadmin:
   - `docker compose --env-file deploy/.env run --rm api node dist/scripts/migrate.js` (la API no arranca si faltan migraciones).
   - `docker compose --env-file deploy/.env exec -e ADMIN_PASSWORD='…' api node dist/scripts/admin.js create correo@bva.cr "Nombre"`
   - **Entre de inmediato** y configure la app autenticadora (ver «Ingreso seguro» abajo): hasta que lo haga, quien conozca la contraseña podría configurarla primero.
5. **HTTPS:** ponga delante un proxy con certificado. La forma más simple es Caddy:
   ```
   bva.cr {
     reverse_proxy 127.0.0.1:8080
   }
   n8n.bva.cr {
     reverse_proxy 127.0.0.1:5678
   }
   ```
   Con Caddy delante de Nginx, `TRUST_PROXY=2`.
6. Importe los flujos de n8n como indica [`automatizaciones.md`](automatizaciones.md).
7. Compruebe `https://bva.cr/api/health/ready`: debe responder 200 con la base de datos conectada.

## Ingreso seguro: segundo factor y Google

### Super administrador: contraseña + app autenticadora (obligatorio)

La contraseña sola **no abre sesión**. El ingreso del super administrador tiene dos pasos:

1. Correo y contraseña. Si son correctos, la API entrega una cookie de un solo uso (`bva_mfa`, `HttpOnly`, `SameSite=Strict`, 5 minutos) y pide el segundo paso.
2. Un código de 6 dígitos de una app autenticadora (Google Authenticator, Authy, 1Password…) o, en su defecto, un código de recuperación.

**Primer ingreso:** la pantalla muestra la clave de la app (o su dirección `otpauth://`), pide el primer código y entrega **10 códigos de recuperación, una sola vez**. Guárdelos en un gestor de contraseñas. Cada uno sirve una vez y avisa por correo al usarse. Al activarse el segundo factor también llega un correo: si usted no lo configuró, alguien conoce la contraseña.

**Perdió el teléfono y los códigos:** quien administra el servidor puede quitar el segundo factor; el super administrador lo configurará de nuevo al entrar y se cierran sus sesiones:

```bash
docker compose --env-file deploy/.env exec api node dist/scripts/admin.js mfa-reset correo@bva.cr
```

**`MFA_ENCRYPTION_KEY`** cifra el secreto de cada app en la base. Es obligatoria en producción. Si se pierde o cambia, los secretos guardados no se pueden leer: habrá que correr `mfa-reset` para cada super administrador. Respalde `deploy/.env`.

Protecciones: cada código sirve una sola vez (aunque dure 30 s), 5 intentos por paso, los fallos suman al bloqueo de la cuenta y de la IP, y una IP bloqueada tampoco puede probar el segundo factor.

### Empresas: «Continuar con Google» + código por correo (opcional)

Los usuarios de las empresas pueden entrar con su cuenta de Google. Google confirma quién es; además, **siempre** se pide un código de 6 dígitos que llega al correo de la cuenta (10 minutos, 5 intentos, hasta 3 reenvíos). La cuenta debe existir ya: Google nunca crea cuentas ni entra al panel del super administrador.

Para activarlo, en [Google Cloud Console](https://console.cloud.google.com/):

1. Cree un proyecto y, en **APIs y servicios → Pantalla de consentimiento de OAuth**, configure la app (tipo externo, nombre, correo de soporte, dominio `bvabusinessolution.com`). Basta con los alcances `openid` y `email`, que no requieren verificación de Google.
2. En **Credenciales → Crear credenciales → ID de cliente de OAuth**, tipo **Aplicación web**. En **URI de redireccionamiento autorizados** agregue exactamente `https://api.bvabusinessolution.com/api/auth/google/callback` (no hacen falta «orígenes de JavaScript»).
3. Pase a **Producción** la pantalla de consentimiento (en «Pruebas» solo entran los usuarios de prueba).
4. En `deploy/.env` complete las tres variables y reinicie la API:
   ```
   GOOGLE_CLIENT_ID=…
   GOOGLE_CLIENT_SECRET=…
   GOOGLE_REDIRECT_URI=https://api.bvabusinessolution.com/api/auth/google/callback
   ```
   Las tres juntas o ninguna. Sin ellas el botón no aparece. Hace falta SMTP configurado (el código llega por correo) y `APP_URL` con la dirección del sitio (a donde vuelve Google).

Protecciones: `state` aleatorio atado al navegador por una cookie, PKCE, `nonce` verificado dentro del `id_token`, correo verificado por Google, y la cuenta queda vinculada al `sub` de Google en el primer ingreso (otra cuenta de Google con el mismo correo no entra). Si el correo está en varias empresas, se pide elegir una antes de enviar el código.

## Opción B: servicios administrados

- **Sitio:** Cloudflare Pages o Netlify.
  - Carpeta `bva-frontend`, comando `npm run build`, salida `dist`.
  - `public/_headers` y `public/_redirects` se aplican solos.
  - Si la API va en otro dominio, agregue ese dominio a `connect-src` en `_headers` y en `CORS_ORIGIN`. La cookie entre dominios distintos exige `SameSite=None; Secure`, así que es preferible un subdominio del mismo sitio (por ejemplo `api.bva.cr`).
- **API:** Railway o Render con `bva-backend/Dockerfile` y contexto en la raíz. `TRUST_PROXY=1`.
- **MySQL:** el de Railway, Aiven o PlanetScale (compatible con MySQL 8). Active los respaldos diarios del proveedor.
- **n8n:** n8n Cloud, o el servicio n8n de Railway.

## Lista de verificación antes de entregar

- [x] URLs públicas con HTTPS: https://bvabusinessolution.com y https://api.bvabusinessolution.com/api.
- [ ] `NODE_ENV=production`, secretos nuevos (nunca los de desarrollo; incluida `MFA_ENCRYPTION_KEY`) y `CORS_ORIGIN` con el dominio real.
- [ ] Cada super administrador configuró su app autenticadora y guardó sus códigos de recuperación.
- [x] `VITE_CONTACT_WHATSAPP`, el correo y los datos legales reales, en Cloudflare Pages (si faltan, el build de producción falla).
- [ ] `AGENTS_LLM_API_KEY` configurada si se van a mostrar los agentes.
- [ ] SMTP configurado (recuperación de contraseña y avisos).
- [x] Superadmin creado.
- [ ] Usuarios de prueba por rol (`npm run seed` con `SEED_PASSWORD`), anotados para el evaluador fuera del repositorio.
- [ ] Capturas de: login por rol, panel, admin, agentes, flujos de n8n en ejecución y pruebas (`npm test`).
- [ ] `deploy/respaldar.sh` en cron con `BACKUP_REMOTE` y `BACKUP_PING_URL`; clave del respaldo en el gestor de contraseñas.
- [ ] Prueba de restauración aislada (`deploy/probar-restauracion.sh`) registrada en `deploy/.restauraciones`.
- [ ] Despliegue con `PAGES_DEPLOY_HOOK` y ensayo de `desplegar.sh --revertir` registrados.
- [ ] Medición de IA (`npm run bench` en `agents/`) y decisión de modelo, cuota o precio para atención y RAG.
- [ ] ONVO en producción validado (ver «Validación en producción» en [`pagos.md`](pagos.md)).
