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
   Hace falta uno distinto para `JWT_SECRET`, `TRACKING_SECRET`, `N8N_WEBHOOK_SECRET`, `N8N_ENCRYPTION_KEY` y las contraseñas de MySQL.
3. `docker compose --env-file deploy/.env --profile nginx up -d --build` (el perfil `nginx` incluye el sitio). Esto levanta:
   - MySQL.
   - La API.
   - El sitio con Nginx en `:8080`, que reenvía `/api` a la API.
   - n8n, solo en `127.0.0.1:5678`.
   - El respaldo diario de MySQL, con 14 días de retención. Los archivos subidos viven en el volumen `files-data`, que ese respaldo **no** incluye: cópielo aparte.
4. Aplique las migraciones y cree el superadmin:
   - `docker compose --env-file deploy/.env run --rm api node dist/scripts/migrate.js` (la API no arranca si faltan migraciones).
   - `docker compose --env-file deploy/.env exec -e ADMIN_PASSWORD='…' api node dist/scripts/admin.js create correo@bva.cr "Nombre"`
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
- [ ] `NODE_ENV=production`, secretos nuevos (nunca los de desarrollo) y `CORS_ORIGIN` con el dominio real.
- [x] `VITE_CONTACT_WHATSAPP`, el correo y los datos legales reales, en Cloudflare Pages (si faltan, el build de producción falla).
- [ ] `AGENTS_LLM_API_KEY` configurada si se van a mostrar los agentes.
- [ ] SMTP configurado (recuperación de contraseña y avisos).
- [x] Superadmin creado.
- [ ] Usuarios de prueba por rol (`npm run seed` con `SEED_PASSWORD`), anotados para el evaluador fuera del repositorio.
- [ ] Capturas de: login por rol, panel, admin, agentes, flujos de n8n en ejecución y pruebas (`npm test`).
- [ ] Respaldo del volumen `files-data` (archivos de las empresas).
- [ ] Probar el respaldo: restaurar un `.sql.gz` en una base de pruebas.
