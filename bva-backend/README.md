# bva-backend

API multi-tenant de BVA Business Solutions: Node.js 20+, TypeScript, Express 5, MySQL 8 con el ORM Sequelize, sesiones JWT en cookie, bcrypt y panel de super administrador. No se escribe SQL a mano: todo pasa por los modelos.

## Arranque

```bash
cp .env.example .env          # llenar DB_*, JWT_SECRET y (en producción) TRACKING_SECRET
npm install                   # la base de datos (vacía) debe existir; las tablas las crea Sequelize
npm run dev      # tsx watch
npm run build    # compila a dist/
npm start        # node dist/server.js
```

En desarrollo, al arrancar se aplican las migraciones y Sequelize crea las tablas que falten (ver «Migraciones»).
`npm test` corre las pruebas con SQLite (en memoria; las de concurrencia, en un archivo temporal), sin necesitar MySQL.

`npm run test:mysql` corre aparte las pruebas que solo MySQL reproduce: filas contadas al actualizar, aislamiento entre transacciones, bloqueos de fila, interbloqueos y migraciones. Usa una base de pruebas **vacía y propia**, que se borra entera; su nombre debe incluir `test`. Lo más simple es una instancia aparte, sin tocar la de trabajo:

```powershell
# Una sola vez: instancia vacía con root sin contraseña, solo en 127.0.0.1
& "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysqld.exe" --initialize-insecure --datadir="C:\Users\<usuario>\mysql-test-data"
# Cada vez: arrancarla en el puerto 3307 (en otra ventana)
& "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysqld.exe" --datadir="C:\Users\<usuario>\mysql-test-data" --port=3307 --bind-address=127.0.0.1 --mysqlx=OFF --console
# Una sola vez: crear la base
& "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe" -h 127.0.0.1 -P 3307 -u root -e "CREATE DATABASE bva_test CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci"
# Correr las pruebas
$env:DB_HOST='127.0.0.1'; $env:DB_PORT='3307'; $env:DB_USER='root'; $env:DB_PASSWORD=''; $env:MYSQL_TEST_DB='bva_test'; npm run test:mysql
```

Sin `MYSQL_TEST_DB`, esas pruebas se saltan.

## Estructura

| Carpeta | Contenido |
| --- | --- |
| `src/config/` | Variables de entorno validadas y conexión de Sequelize |
| `src/models/` | Modelos Sequelize (43 tablas: plataforma, seguridad, agentes, logística y cuentas por cobrar), relaciones y reglas; las consultas siempre filtran por `tenantId` |
| `src/controllers/` | Responden (y validan lo que no pasa por un middleware) |
| `src/validators/` | Esquemas que aplica `middlewares/validateBody.ts` en ingreso, usuarios y formulario público |
| `src/routes/` | Rutas y qué middleware protege cada una |
| `src/middlewares/` | `verifyToken` (sesión), `verifyAgentAuth` (sesión o token de agente), `requireRole`/`requireSuperAdmin`/`requireModule`, cabeceras, CORS, CSRF, bloqueo por IP, límites, errores |
| `src/services/` | Cliente de IA, puerto de datos de los agentes (paquete `../agents`), fuentes externas (tipo de cambio BCCR, clima), corte de accesos (`userAccess`), empresa de plataforma y limpieza periódica |
| `src/utils/` | JWT, cookies, sesión, flujo de ingreso, bitácora, validación, contraseñas, tokens de agente, errores del ORM, logger y apagado |
| `src/scripts/` | `admin.ts`: primer super administrador y desbloqueos de emergencia · `grantAgentLicense`: activa licencias de agentes (`npm run agents:license`) |

## Datos de prueba

```bash
# PowerShell:  $env:SEED_PASSWORD='una-clave-de-12-o-mas'; npm run seed
SEED_PASSWORD='una-clave-de-12-o-mas' npm run seed
```

Crea la empresa de plataforma (BVA, marcada con `isPlatform`, con licencia del agente de seguimiento), licencias de ejemplo, datos de cada módulo y 3 empresas (`selva-verde`, `sonria`, `cafe-la-esquina`) con un usuario por rol
(`owner@<negocio>.demo.bva.cr`, `admin@…`, `agent@…`, `viewer@…`), sus módulos y solicitudes. Es idempotente y no corre
en producción. La contraseña sale de `SEED_PASSWORD` y nunca se escribe en el repositorio.

## Primer super administrador

```bash
# PowerShell:  $env:ADMIN_PASSWORD='una-clave-de-12-o-mas-caracteres'; npm run admin -- create correo@bva.cr "Nombre Apellido"
ADMIN_PASSWORD='una-clave-de-12-o-mas-caracteres' npm run admin -- create correo@bva.cr "Nombre Apellido"
```

Si el propio super administrador queda bloqueado (desde el panel solo otro super administrador puede liberarlo), el
operador del servidor tiene una salida de emergencia: `npm run admin -- unblock-admin correo@bva.cr` o
`npm run admin -- unblock-ip 203.0.113.5`. Queda en la bitácora como actor `system`.

La primera vez que entra, el super administrador **configura su app autenticadora** (segundo factor obligatorio, ver
«Segundo factor y Google»). Si pierde el teléfono y los códigos de recuperación: `npm run admin -- mfa-reset correo@bva.cr`.

## Perfiles

| Perfil | Ingreso | Qué hace |
| --- | --- | --- |
| **Super administrador** (`super_admins`, sin empresa) | `POST /api/admin/auth/login` | Gestiona todas las empresas: módulos, bitácora, ingresos, bloqueos, campañas, solicitudes y agentes de IA |
| **Usuarios de una empresa** (`owner`, `admin`, `agent`, `viewer`) | `POST /api/auth/login` | Operan solo los datos de su empresa y ven únicamente los módulos que se les habilitó |

## Rutas

Todas bajo `/api`. Las peticiones que cambian datos (`POST/PUT/PATCH/DELETE`) exigen `Origin` permitido y cuerpo JSON,
y el navegador debe enviarlas con `credentials: 'include'` (la sesión viaja en una cookie).

| Método | Ruta | Acceso |
| --- | --- | --- |
| GET | `/health` | Pública: el proceso está vivo |
| GET | `/health/ready` | Pública, sin límite de peticiones: 200 si la base responde, 503 si no (para el orquestador) |
| GET | `/tenants/:slug/theme` | Pública: color y logo de la marca blanca |
| GET | `/tenants/:slug/site` | Pública: marca, módulos habilitados y promociones vigentes de la empresa |
| POST | `/requests` | Pública (10 cada 15 min por IP): contacto; exige consentimiento y trae campo trampa para bots. Con `intent: "purchase"` es una contratación y exige `termsAccepted`. Las versiones legales aceptadas quedan en la bitácora. Responde `trackingCode` |
| POST | `/requests/track` | Pública (30 cada 15 min por IP): `{ code, email }` → estado y fechas de la solicitud, sin datos personales ni notas. Código o correo incorrecto: siempre 404 |
| POST | `/auth/login` · `/auth/logout` | Ingreso y salida de una empresa |
| GET | `/auth/me` · `/tenant` · `/tenant/modules` | Usuario de empresa con sesión |
| GET | `/tenant/requests` | owner, admin o agent: solicitudes que dejaron sus clientes (el visor no ve datos personales) |
| POST | `/tenants/register` | Pública (10 cada 15 min por IP): alta de empresa en prueba de 14 días con su dueño; exige aceptar términos y privacidad (con versión) y guarda la constancia en `consents`. Slugs reservados (`bva`, `admin`…) |
| POST | `/auth/forgot` · `/auth/reset` | Pública: `{ tenantSlug, email }` responde siempre 202 y, si la cuenta existe, envía un enlace de un solo uso (30 min, solo se guarda su SHA-256). `{ token, password }` cambia la contraseña, cierra todas las sesiones (no libera bloqueos de seguridad) |
| PATCH · POST | `/auth/me` · `/auth/password` | Usuario de empresa: editar su nombre; cambiar su contraseña con la actual (cierra sus otras sesiones) |
| GET | `/account/consents` | Usuario de empresa: sus consentimientos |
| GET · POST | `/users` | GET: owner, admin o viewer (auditor, sin último ingreso). POST: owner o admin (solo un owner crea otro owner); el alta queda en la bitácora |
| PATCH · POST | `/users/:id` · `/users/:id/reset-password` | owner o admin: rol, estado, nombre y área; enviar enlace de restablecimiento. Nadie cambia su propio rol o estado, un admin no toca dueños y siempre queda un dueño activo. Desactivar revoca sesiones y tokens de agente. Auditado y en transacción |
| GET | `/tenant/consents` · `/tenant/deletion-requests` | owner, admin o viewer: consentimientos y bajas de la empresa |
| GET · POST | `/account/deletion-requests` | Usuario de empresa: pedir la baja de su cuenta confirmando la contraseña (el único dueño no puede) |
| GET · PATCH | `/admin/deletion-requests` | Super administrador: resolver bajas. Completar anonimiza la cuenta, cierra sus sesiones y revoca sus tokens de agente; el usuario recibe un correo con lo que se conserva por ley |

El área del colaborador (`users.area`: contabilidad, marketing, rrhh, ventas, operaciones, atencion, general) limita qué
agentes de IA ve y ejecuta un usuario con rol `agent` (`services/agentAreas.ts`). Sin área o con «general» no se filtra.
El correo sale por SMTP (`SMTP_*`, `MAIL_FROM`); sin SMTP, en desarrollo se escribe en la consola.
| POST | `/admin/auth/login` | Ingreso del super administrador |
| GET/POST/PATCH | `/admin/tenants`, `/admin/tenants/:id` | Super administrador: empresas (estado, marca, dueño inicial) |
| GET · PUT | `/admin/modules` · `/admin/tenants/:id/modules` | Catálogo y checks de módulos por empresa |
| GET | `/admin/dashboard` | Resumen del panel |
| GET | `/admin/audit-logs` · `/admin/logins` | Bitácora de movimientos y historial de ingresos (solo lectura) |
| GET/POST/DELETE | `/admin/security/blocks` | Bloqueos por IP y cuenta; solo aquí se desbloquea |
| GET/DELETE | `/admin/security/sessions` | Sesiones abiertas y cierre forzado |
| GET/POST/PATCH/DELETE | `/admin/campaigns` | Promociones y campañas que se ven en las páginas de los clientes |
| GET/PATCH · POST | `/admin/requests` · `/admin/requests/:id/notes` | Solicitudes (CRM): contactos y compras, estado, responsable y notas |
| GET/POST/PATCH/DELETE | `/admin/ai-agents` | **Obsoleto**: fichas de configuración que no ejecutan nada (ver «AiAgent y Agent») |
| GET | `/agents` | Sesión de empresa o token de agente: catálogo, licencias y qué puede ejecutar |
| POST | `/agents/:slug/run` · `/agents/rag/ask` | Sesión (según rol) o token de agente (según alcance); licencia vigente; 20 por minuto por empresa |
| GET | `/agent-runs` | Sesión: owner, admin y viewer ven la empresa; agent solo las suyas |
| POST | `/agent-runs/:id/approve` | Sesión con rol owner o admin |
| GET · POST · DELETE | `/agent-tokens` · `/agent-tokens/:id` | Sesión con rol owner o admin |

Con token de agente (`Authorization: Bearer bva_agt_...`, para n8n o tareas autónomas) las rutas `/agents` no exigen
`Origin`: esa credencial no viaja en la cookie, así que no hay riesgo de CSRF.
Los agentes de IA viven en [`../agents`](../agents/README.md). `npm run dev`, `build`, `typecheck` y `test` compilan antes ese paquete.

Los listados paginan con `?page=` y `?limit=` (máximo 100).

### Módulos del CRM de la empresa (`src/routes/crm.ts`)

Cada ruta exige su módulo activo (`requireModule`). Leen owner, admin, agent y viewer (el visor no recibe contactos,
notas ni direcciones, y los nombres salen abreviados). Crean y editan owner, admin y agent. Catálogos, anulaciones y
borrados: solo owner o admin. El tenant sale siempre de la sesión; un id de otra empresa responde 404.

| Módulo | Rutas |
| --- | --- |
| `crm` | `/crm/customers` (+ `/:id`), `/crm/leads` (+ `/funnel`, `/:id`, `/:id/convert`), `POST /crm/requests/:id/convert` |
| `appointments` | `/agenda/appointments` (+ `/:id`, `/:id/cancel`), `/agenda/services`, `/agenda/staff` |
| `tourism` | `/tourism/properties`, `/tourism/bookings`, `/tourism/availability`, `/tourism/occupancy` |
| `commerce` | `/commerce/products` (+ `/:id/stock`, `/:id/movements`), `/commerce/low-stock`, `/commerce/orders`, `/receivables` (+ `/:id/payments`, `/:id/cancel`), `/logistics/vehicles`, `/logistics/drivers`, `/logistics/dispatches` |
| cualquiera de los anteriores | `GET /customers/lookup?q=` (no viewer) |
| ninguno | `GET /billing/subscription` (solo owner) · `GET /tenant/stats` (cifras por módulo activo) |

Las listas principales aceptan `q`, `status`, `from`, `to` y `format=csv` (máximo 5000 filas, queda en la bitácora y las
celdas que empiezan con `= + - @` llevan un apóstrofo para que no se ejecuten como fórmula).

## Accesos, tokens de agente y empresa de plataforma

- Un token de agente solo sirve si su empresa **y la persona que lo creó** siguen activas.
- Al desactivar, anonimizar o quitar permisos a un usuario hay que llamar a
  `revokeUserAccess(userId, { transaction, reason })` (`src/services/userAccess.ts`) dentro de la misma transacción:
  cierra sus sesiones, revoca sus tokens y devuelve `{ sessions, agentTokens }`.
- La empresa de BVA se reconoce por `tenants.is_platform`, **no por su identificador**. La API nunca fija esa marca: al
  arrancar (y en `seed` y `agents:license`), si ninguna empresa la tiene, se marca la de `BVA_PLATFORM_TENANT_SLUG`.
  Si esa empresa aún no existe (instalación nueva), créela con `npm run admin -- platform "BVA Business Solutions"`.
- Identificadores reservados (`bva`, `admin`, `api`, `www`, `app`, `panel`, etc.; lista en
  `src/services/platformTenant.ts`): no se pueden usar al crear ni al editar una empresa.
- Crear y revocar tokens y aprobar ejecuciones queda en la bitácora (`agent_token.create`, `agent_token.revoke`,
  `agent_run.approve`).
- Carreras resueltas en la base: aprobación con UPDATE condicional; una sola baja pendiente por usuario
  (`pending_user_id` único); un solo bloqueo activo por IP o cuenta (`active_key` único); tope de 20 tokens activos
  con la fila de la empresa bloqueada (`SELECT … FOR UPDATE`).

### AiAgent y Agent

Decisión: **`Agent` es el modelo vigente** (catálogo del paquete `../agents`, con `AgentLicense`, `AgentToken` y
`AgentRun`). `AiAgent` (`ai_agents`, `/admin/ai-agents`) es redundante: guarda instrucciones, `webhookUrl` y
`credentialRef` que ningún proceso lee, y el panel web no lo usa. Queda **marcado como obsoleto**, sin ampliarlo. No se
borra la tabla ni las rutas; retirarlas (junto con la cifra `aiAgents` del dashboard) queda para una migración posterior.

## Rutas de la matriz de permisos

Ver la equivalencia de roles en [`../docs/roles_y_permisos.md`](../docs/roles_y_permisos.md). Todo cambio queda en la bitácora y el tenant sale de la sesión.

| Método | Ruta | Acceso |
| --- | --- | --- |
| GET | `/public/legal/:documento` | Pública: versión vigente de `terminos`, `privacidad` o `cookies` |
| GET · PUT | `/admin/legal` · `/admin/legal/:documento` | Superadmin: historial y publicar una versión `{ version, title, body }` |
| GET | `/roles` · `/admin/roles` | owner, admin, viewer · superadmin |
| PATCH | `/users/:id/role` | owner o admin: `{ role }` |
| GET | `/subscriptions` | owner o admin: su plan, historial y pagos |
| GET · POST · PATCH | `/admin/subscriptions` (+ `/:id`) | Superadmin. Una sin cancelar por empresa |
| POST | `/admin/subscriptions/:id/payments` | Superadmin: `{ amount, method, status?, paidOn?, reference?, renew? }`; el comprobante no se repite |
| GET · PATCH | `/admin/payments` (+ `/:id`) | Superadmin: confirmar o rechazar pendientes |
| GET | `/admin/revenue` | Superadmin: recurrente, cobrado por mes y pendiente, por moneda |
| GET · POST · PATCH | `/platform/notes` (+ `/:id`) | Superadmin: notas internas sobre cada empresa |
| POST | `/platform/agents/clients/run` | Superadmin: agente 16 (10 por minuto) |
| PATCH | `/tenant/branding` | owner o admin: `{ primaryColor?, logoUrl? }` (https) |
| GET | `/consents` · `/admin/consents/summary` | owner, admin, viewer · superadmin (cifras) |
| GET · POST · PATCH · DELETE | `/social-posts` (+ `/:id`, `/:id/submit`, `/:id/approve`) | Módulo `campaigns`. owner, admin y agent (solo los suyos); aprobar y eliminar: owner o admin |
| GET · POST · DELETE | `/files` (+ `/:id/download`) | Módulo `ai_agents`. Subir y descargar: owner, admin, agent; eliminar: owner o admin; viewer solo lista |
| POST | `/webhooks/waha` | WAHA con HMAC; solo existe si está configurado |

### Archivos

`POST /files { name, contentBase64 }`: PDF, PNG, JPG o XML detectados por su contenido, hasta 2 MB, con cupo de 500 archivos y 100 MB por empresa. Se guardan en `FILES_DIR/<empresa>/` con un nombre generado (fuera del código y del sitio) y solo salen como descarga autenticada. No hay antivirus: trate lo descargado como contenido de terceros.

### WhatsApp (WAHA)

`/webhooks/waha` se monta antes de CORS, CSRF y del lector de JSON, y es la única ruta sin comprobación de `Origin`. Cuerpo en crudo (64 kB), HMAC-SHA512, tabla `waha_messages` con índice único y borrado a los 90 días. Detalle en [`docs/whatsapp-waha.md`](../docs/whatsapp-waha.md).

## Automatización (n8n)

`POST` a `N8N_WEBHOOK_URL` con el cuerpo `{ id, event, at, data }` (`id` único por evento, para descartar duplicados) y:

| Cabecera | Valor |
| --- | --- |
| `X-BVA-Timestamp` | Segundos unix |
| `X-BVA-Signature` | `sha256=` + hex de HMAC-SHA256(`N8N_WEBHOOK_SECRET`, `<timestamp>.<cuerpo>`) |

El flujo debe calcular la firma sobre el cuerpo **crudo**, compararla y rechazar diferencias de más de 300 s. En
producción, si hay URL, el secreto es obligatorio.

## Operación

- **Registros:** una línea JSON por evento (`src/utils/logger.ts`), nivel con `LOG_LEVEL`. Cada petición recibe un
  `X-Request-Id` (se reutiliza el que llegue si es válido) que acompaña todo lo registrado durante ella.
- **Limpieza:** al arrancar y cada hora se borran los intentos de ingreso de más de 90 días y las sesiones terminadas
  hace más de 7.
- **Apagado:** con SIGTERM/SIGINT termina las peticiones en curso y cierra la base; a los 10 s fuerza la salida.
- **Bloqueo por IP:** se consulta con una caché de 30 s en memoria. En el proceso que bloquea o libera el cambio es
  inmediato; en otras instancias tarda hasta 30 s.

## Segundo factor y Google

**Super administrador (obligatorio).** `POST /admin/auth/login` ya no abre sesión: responde `{ kind: 'mfa' }` o
`{ kind: 'mfa_setup' }` y deja la cookie `bva_mfa` (un solo uso, 5 minutos, `HttpOnly`, `SameSite=Strict`, ruta `/api`).
La sesión llega después:

| Ruta | Qué hace |
|---|---|
| `POST /admin/auth/mfa` `{ code }` | Código TOTP de 6 dígitos o de recuperación (`XXXX-XXXX`). Abre la sesión. |
| `POST /admin/auth/mfa/setup` | Primera vez: genera el secreto (`secret`, `otpauthUrl`). |
| `POST /admin/auth/mfa/confirm` `{ code }` | Confirma la app, entrega 10 códigos de recuperación (una vez) y abre la sesión. |
| `POST /admin/auth/mfa/recovery-codes` `{ password, code }` | Con sesión: códigos nuevos; los anteriores dejan de valer. |
| `POST /auth/challenge/cancel` | Deja el paso y borra la cookie. |

- TOTP propio (RFC 6238, `src/utils/totp.ts`, probado con los vectores del RFC). Cada paso de 30 s se acepta una sola vez
  (reclamo atómico en la base). El secreto se guarda **cifrado** (AES-256-GCM, `MFA_ENCRYPTION_KEY`); los códigos de
  recuperación, solo como SHA-256.
- 5 intentos por paso; cada fallo suma al bloqueo de la cuenta y de la IP. `blockedIpGuard` también cubre estos pasos.
- Se avisa por correo al activar el segundo factor y al usar un código de recuperación.
- Quitarlo: solo el operador del servidor (`admin mfa-reset <correo>`), que además cierra las sesiones.

**Google para las empresas (opcional, `GOOGLE_*`).** Solo usuarios de empresas que ya existen; nunca crea cuentas ni
entra al panel de super administrador.

| Ruta | Qué hace |
|---|---|
| `GET /auth/methods` | `{ google: boolean }`. La web esconde el botón si es `false`. |
| `GET /auth/google/start` | Redirige a Google con `state`, PKCE (S256) y `nonce`; cookie `bva_oauth` (`SameSite=Lax`). |
| `GET /auth/google/callback` | Vuelta de Google. Valida cookie y `state` (se gasta aunque falle), canjea el código, verifica el `id_token` (firma, audiencia, `nonce`, correo verificado) y envía el código por correo. Redirige a `${APP_URL}/ingresar?google=code\|choose\|error`. |
| `GET /auth/google/pending` | En qué paso va (`code` o `choose`), con el correo enmascarado. |
| `POST /auth/google/choose` `{ tenantSlug }` | Si el correo está en varias empresas. |
| `POST /auth/google/verify` `{ code }` | Código del correo (10 min, 5 intentos): abre la sesión. |
| `POST /auth/google/resend` | Otro código (pausa de 60 s, máximo 3). |

La cuenta queda vinculada al `sub` de Google en el primer ingreso; otra cuenta de Google con el mismo correo no entra.
Código en `src/services/googleLogin.ts` (con `GoogleVerifier` inyectable: las pruebas usan uno falso, `createApp({ google })`).
Pruebas: `test/totp.test.ts`, `test/adminMfa.test.ts` y `test/googleLogin.test.ts`.

## Sesión y cookie

- El JWT (HS256, con emisor y audiencia) viaja solo en una **cookie HttpOnly, `SameSite=Strict` y `Secure` en producción**
  (`__Host-bva_session`). Nunca va en el cuerpo de la respuesta ni queda al alcance de JavaScript.
- Cada JWT apunta a una **sesión guardada en el servidor** (`sessions`). Sin sesión vigente el token no sirve, y se
  puede revocar al instante (cierre de sesión, bloqueo, empresa suspendida, cuenta desactivada).
- **Cookie, token y sesión caducan a la vez: 5 minutos de inactividad como máximo** (`SESSION_IDLE_MINUTES`, tope 5).
  Cada petición válida renueva las tres. Además, vida máxima de 8 horas (`SESSION_ABSOLUTE_HOURS`) aunque haya actividad.

## Bloqueos y límites

- **Por cuenta:** `LOGIN_MAX_FAILS_USER` fallos dentro de la ventana bloquean la cuenta (de empresa o super administrador)
  y cierran sus sesiones. **Por IP:** `LOGIN_MAX_FAILS_IP` fallos, de cualquier cuenta o correo inventado, bloquean la IP.
- Los bloqueos son persistentes y **solo un super administrador los libera** (`DELETE /admin/security/blocks/:id`).
  Una IP bloqueada no puede ni abrir la API, salvo el área de administración con sesión de super administrador abierta,
  para que nunca nadie quede sin poder desbloquear.
- Un ingreso fallido responde siempre lo mismo y tarda lo mismo (exista o no la cuenta, o esté bloqueada).
- Límites de peticiones (`express-rate-limit`): global por IP, ingreso por IP, administración por cuenta, formularios
  públicos por IP y ejecuciones de agentes por empresa; al pasarlos responde 429.
- **Al escalar hace falta Redis.** Los contadores viven en la memoria de cada proceso: con varias instancias cada una
  cuenta por separado (el límite real se multiplica) y un reinicio los pone en cero. Antes de la segunda instancia,
  instale un almacén (p. ej. `rate-limit-redis` con `REDIS_URL`) y páselo en `server.ts`:
  `createApp({ rateLimitStore: (name) => new RedisStore({ prefix: 'rl:' + name + ':', sendCommand }) })`.
  Hoy `REDIS_URL` no se lee ni se requiere.
- Nota de diseño: bloquear por intentos permite que alguien bloquee a propósito una cuenta ajena a base de fallos.
  Es el costo de la política elegida; por eso solo se bloquean cuentas reales y el super administrador las libera.

## Seguridad (OWASP Top 10:2025)

| # | Riesgo | Qué se aplica |
| --- | --- | --- |
| A01 | Control de acceso | Denegar por defecto: `/admin` exige sesión de super administrador; el tenant sale siempre de la sesión, nunca del cuerpo; módulos por empresa (`requireModule`); ids de ruta solo dígitos; campos permitidos explícitos (sin asignación masiva) |
| A02 | Configuración incorrecta | Helmet con CSP `default-src 'none'`, HSTS en producción, CORS con lista de orígenes (nunca `*`), `x-powered-by` apagado, `Cache-Control: no-store` en sesión y administración, variables validadas al arrancar, errores genéricos |
| A03 | Cadena de suministro | Pocas dependencias, `package-lock.json` fijo (use `npm ci`), cookies y validación sin paquetes extra. `npm audit` reporta un aviso moderado en `uuid` (dependencia de Sequelize) que no se aprovecha: Sequelize solo usa uuid v4 sin el parámetro afectado; revisar al actualizar Sequelize |
| A04 | Criptografía | bcrypt costo 12 (renovación automática), JWT HS256 fijo con secreto de 32+ caracteres, cookie Secure/HttpOnly, ids de sesión aleatorios (UUID v4), sin secretos en la bitácora |
| A05 | Inyección | Solo ORM (sin SQL a mano), LIKE con comodines escapados, URL solo http(s) (sin `javascript:`), webhooks y imágenes solo https |
| A06 | Diseño inseguro | Super administrador en tabla y flujo aparte, contraseña de 12+ caracteres, módulos apagados por defecto, campañas y agentes se pausan en vez de borrarse, solicitudes con consentimiento (Ley 8968) |
| A07 | Fallas de autenticación | bcrypt, bloqueo por cuenta e IP, mensaje y tiempo parejos, sesión de 5 min de inactividad, revocación inmediata, límite de ingresos |
| A08 | Integridad | JSON estricto con límite de 100 kB, cuerpo solo `application/json`, `Origin` obligatorio al cambiar datos (CSRF), bitácora que no se puede modificar ni borrar |
| A09 | Registro y monitoreo | Bitácora de todo cambio dentro de la misma transacción que el cambio (si no se registra, no se hace), historial de ingresos, eventos de bloqueo, panel con fallos de las últimas 24 h |
| A10 | Condiciones excepcionales | Todo error de sesión deniega el acceso, los errores de Express 5 pasan al manejador central, procesos con `unhandledRejection`/`uncaughtException` que reinician limpio |

Pendiente para producción: HTTPS con `TRUST_PROXY` correcto, un MySQL propio con usuario de mínimos privilegios, rotación de
`JWT_SECRET`, y pruebas contra MySQL real (las de `npm test` usan SQLite en memoria).

## Código de seguimiento

`BVA-<id>-<firma>`: la firma es un HMAC del id con `TRACKING_SECRET` (`src/utils/trackingCode.ts`).
No se guarda en la base, así que no cambia el esquema. Nadie puede fabricar el código de otra solicitud, y además
se pide el correo. `TRACKING_SECRET` es obligatoria en producción; solo en desarrollo, si falta, la llave es
`tracking:<JWT_SECRET>` (la anterior). Al cambiar la llave, los códigos ya entregados dejan de funcionar.

## Aislamiento por tenant

Todo modelo de empresa lleva `tenantId` y las consultas lo filtran. Sequelize crea claves foráneas simples, no compuestas
`(tenant_id, id)`, así que la base de datos no impide por sí sola mezclar datos de dos negocios: cada consulta nueva
debe filtrar por tenant. Las validaciones de los modelos (slug, color, precios, fechas) reemplazan los CHECK de MySQL.

## Migraciones

`sequelize.sync()` no altera tablas existentes, así que cada cambio de columnas o índices es una migración en `src/migrations/` (con el ORM, sin SQL a mano).

- Desarrollo: la API las aplica al arrancar. También con `npm run migrate`.
- Producción: haga un respaldo, ejecute `node dist/scripts/migrate.js` y luego arranque. Si faltan migraciones, la API no levanta.
