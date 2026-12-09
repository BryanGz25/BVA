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
4. `bash deploy/desplegar.sh` (en `/opt/bva`, también para cada actualización): `git pull`, build, migraciones,
   `up -d` y comprobación de `/api/health/ready`. Los pasos manuales de abajo hacen lo mismo.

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

**4. Respaldos fuera del VPS:** copie a otro lado el volumen `mysql-backups` y también `files-data`.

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
   - El respaldo diario de MySQL, con 14 días de retención. Los archivos subidos viven en el volumen `files-data`, que ese respaldo **no** incluye: cópielo aparte.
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
- [ ] Respaldo del volumen `files-data` (archivos de las empresas).
- [ ] Probar el respaldo: restaurar un `.sql.gz` en una base de pruebas.
