# Despliegue de BVA

Hay dos caminos. Los dos dejan el sitio y la API **en el mismo dominio**, así la cookie de sesión funciona y la CSP queda en `connect-src 'self'`.

> Los Dockerfile y el `docker-compose.yml` no se han probado en esta máquina porque no tiene Docker. Hay que probarlos la primera vez en el servidor.

## Opción A: un VPS con Docker (recomendada para la entrega)

Sirve cualquier VPS con 2 GB de RAM (Hetzner, DigitalOcean, Contabo) y un dominio.

1. Instale Docker y Docker Compose en el servidor y clone el repositorio.
2. `cp deploy/.env.example deploy/.env` y complete los valores. Genere los secretos con:
   `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`
   Hace falta uno distinto para `JWT_SECRET`, `TRACKING_SECRET`, `N8N_WEBHOOK_SECRET`, `N8N_ENCRYPTION_KEY` y las contraseñas de MySQL.
3. `docker compose --env-file deploy/.env up -d --build`. Esto levanta:
   - MySQL.
   - La API.
   - El sitio con Nginx en `:8080`, que reenvía `/api` a la API.
   - n8n, solo en `127.0.0.1:5678`.
   - El respaldo diario de MySQL, con 14 días de retención. Los archivos subidos viven en el volumen `files-data`, que ese respaldo **no** incluye: cópielo aparte.
4. Aplique las migraciones y cree el superadmin:
   - `docker compose run --rm api node dist/scripts/migrate.js` (la API no arranca si faltan migraciones).
   - `docker compose exec -e ADMIN_PASSWORD='…' api node dist/scripts/admin.js create correo@bva.cr "Nombre"`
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

- [ ] URLs públicas con HTTPS en el README (sitio, API y n8n si es público).
- [ ] `NODE_ENV=production`, secretos nuevos (nunca los de desarrollo) y `CORS_ORIGIN` con el dominio real.
- [ ] `VITE_CONTACT_WHATSAPP`, el correo y los datos legales reales (si faltan, el build de producción avisa).
- [ ] `AGENTS_LLM_API_KEY` configurada si se van a mostrar los agentes.
- [ ] SMTP configurado (recuperación de contraseña y avisos).
- [ ] Superadmin creado y usuarios de prueba por rol (`npm run seed` con `SEED_PASSWORD`), anotados para el evaluador fuera del repositorio.
- [ ] Capturas de: login por rol, panel, admin, agentes, flujos de n8n en ejecución y pruebas (`npm test`).
- [ ] Respaldo del volumen `files-data` (archivos de las empresas).
- [ ] Probar el respaldo: restaurar un `.sql.gz` en una base de pruebas.
