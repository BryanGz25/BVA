# Roles y permisos

Comparación entre la matriz de permisos ([`anteproyecto/matriz_permisos.json`](anteproyecto/matriz_permisos.json), versión 1.1) y lo que aplica la API. Quien manda son los middlewares de cada ruta (`bva-backend/src/routes/`).

## Equivalencia de roles

| Matriz | Rol en el sistema | Alcance |
| --- | --- | --- |
| SA · Superadmin BVA | `super_admin` (tabla `super_admins`, sin empresa) | Plataforma. Entra por `/api/admin/auth/login` |
| AD · Administrador | `owner` y `admin` | Su empresa. Solo un `owner` crea o modifica a otro `owner`; el plan en el panel lo ve el `owner` |
| CO · Colaborador | `agent` | Su empresa. El campo `users.area` limita los agentes de IA que ve y ejecuta |
| CL · Cliente (usuario final) | **No existe** | No hay cuentas de cliente final. Sus clientes usan el formulario público, el seguimiento con código y WhatsApp |
| AU · Auditor | `viewer` | Solo lectura. No recibe datos personales de clientes ni la salida de los agentes |

`GET /api/roles` (owner, admin, viewer) y `GET /api/admin/roles` (superadmin) devuelven esta equivalencia.

## El superadmin y el agente 16

La matriz reserva el agente 16 (seguimiento de clientes BVA) para SA. Hay dos caminos:

- `POST /api/platform/agents/clients/run`: lo ejecuta el superadmin. Corre sobre la empresa de plataforma (`tenants.is_platform`), sin licencia, y queda en su bitácora de agentes y en la auditoría. Todavía no tiene botón en `/admin`.
- La empresa de plataforma BVA equivale al personal de BVA: sus `owner` y `admin` pueden ejecutarlo con `POST /api/agents/clients/run` si la empresa tiene la licencia. Para las demás empresas ese agente no existe (404).

Solo entrega cifras agregadas por empresa; no lee datos operativos.

## Endpoints de la matriz

Todas las rutas cuelgan de `/api`. Estados: **Hecho** (misma ruta), **Equivalente** (otra ruta o alcance parecido), **Parcial**, **No existe**, **No aplica**.

| Recurso | Matriz | Estado | Ruta real y diferencias |
| --- | --- | --- | --- |
| Iniciar sesión | `POST /auth/login` | Hecho | |
| Recuperar contraseña | `POST /auth/forgot` · `/auth/reset` | Hecho | |
| Registro de empresa | `POST /tenants` | Equivalente | `POST /tenants/register` |
| Mi perfil | `GET`, `PATCH /auth/me` | Hecho | También `POST /auth/password` |
| Mis consentimientos | `GET /account/consents` | Hecho | |
| Eliminar mi cuenta | `POST /account/deletion-requests` | Hecho | |
| Empresas de la plataforma | `/platform/tenants` | Equivalente | `/admin/tenants` |
| Activación de módulos | `/tenants/:id/modules` | Equivalente | SA: `GET /admin/tenants/:id`, `PUT /admin/tenants/:id/modules`. AD: `GET /tenant/modules` |
| Suscripción y cobros | `GET`, `PATCH /subscriptions` | Hecho | SA: `/admin/subscriptions`, `/admin/subscriptions/:id/payments`, `/admin/payments`, `/admin/revenue`. AD: `GET /subscriptions`. Los pagos se registran a mano (sin pasarela) |
| Seguimiento de clientes BVA | `/platform/notes` | Hecho | `GET`, `POST`, `PATCH /platform/notes`. Sin pantalla |
| Usuarios de la empresa | `GET`, `POST`, `PATCH /users` | Hecho | SA: `GET /admin/tenants/:id/users`, `PATCH /admin/tenants/:id/users/:userId` (estado) y `POST /admin/tenants/:id/users/:userId/password-link`. Bloque «Usuarios» en el detalle de empresa, con confirmación en línea. Sin secretos ni enlace en respuesta; cambios auditados, desactivar revoca acceso y conserva al último dueño activo |
| Roles y permisos | `GET /roles` · `PATCH /users/:id/role` | Hecho | |
| Marca de la empresa | `PATCH /tenants/:id/branding` | Equivalente | `PATCH /tenant/branding` (empresa de la sesión). Pantalla «Marca» en `/panel` |
| Páginas en blanco de módulo | `POST /pages` | No existe | |
| Gestión de bajas | `GET /deletion-requests` | Equivalente | AD y AU: `GET /tenant/deletion-requests`. SA: `/admin/deletion-requests` (además resuelve) |
| Consentimientos de la empresa | `GET /consents` | Hecho | SA (agregado): `GET /admin/consents/summary`. Sin pantalla propia |
| Catálogo de agentes | `GET /agents` | Hecho | |
| Bitácora de agentes | `GET /agent-runs` | Hecho | Dueño y administrador ven las salidas de su empresa. El colaborador ve sus ejecuciones. El auditor ve los metadatos de su empresa. El superadministrador consulta metadatos de todas las empresas desde `GET /admin/agent-runs`, con filtros `tenantId`, `agent`, `result` y cursor `before` (`limit` hasta 100). |
| Agentes 1 a 15 | `POST /agents/:slug/run` | Hecho | Rol según el catálogo de `agents/`, área del colaborador y licencia vigente |
| Agente 16 | `POST /agents/clients/run` | Hecho | Ver arriba |
| Tokens de agente | `/agent-tokens` | Hecho | |
| Aprobar salida | `POST /agent-runs/:id/approve` | Hecho | |
| Archivos y facturas | `POST`, `GET /files` | Hecho | Módulo `ai_agents`. PDF, PNG, JPG o XML de hasta 2 MB. AU ve la lista, no descarga. Sin pantalla ni antivirus |
| Despachos | `/shipments` | Equivalente | `/logistics/dispatches`, módulo `commerce`. Se anulan; no se borran |
| Camiones, conductores y rutas | `/trucks` · `/drivers` · `/routes` | Parcial | `/logistics/vehicles` y `/logistics/drivers`. No hay rutas de reparto ni borrado |
| Mapa de flota | `GET /fleet/positions` | No existe | No hay fuente de posiciones (GPS) |
| Pacientes | `/patients` | Equivalente | `/crm/customers`. No hay expediente clínico |
| Citas | `/appointments` | Equivalente | `/agenda/appointments` |
| Borradores de redes | `/social-posts` | Hecho | Módulo `campaigns` (no hay un módulo «Redes sociales» aparte). El colaborador solo ve y edita los suyos |
| Aprobación y programación | `POST /social-posts/:id/approve` | Hecho | El colaborador envía con `/submit`. No publica en la red social |
| Clientes (CRM) | `/crm/customers` | Hecho | El colaborador lista, consulta, edita y exporta solo los que creó o tienen una oportunidad, cita, reserva o pedido asignado a él (incluye citas como profesional vinculado). Los registros anteriores sin creador requieren un vínculo asignado. IDs ajenos responden 404. Eliminar es desactivar y sigue reservado a owner/admin |
| Oportunidades (CRM) | `/crm/leads` | Hecho | El colaborador lista, edita, convierte y exporta solo las asignadas a él; las que crea quedan asignadas a él. El embudo aplica el mismo filtro y los IDs ajenos responden 404. Owner, admin y viewer conservan su alcance anterior |
| Tipo de cambio BCCR | `GET /fx/bccr` | Hecho | Cualquier rol de empresa |
| Clima | `GET /weather` | Parcial | Cualquier rol de empresa, incluido el auditor |
| Webhooks de n8n | `POST /webhooks/n8n/:flujo` | Parcial | `POST /webhooks/n8n/facturas` recibe facturas firmadas del buzón de BVA. |
| Páginas legales | `GET /public/legal/:documento` | Hecho | `terminos`, `privacidad`, `cookies`; SA publica con `PUT /admin/legal/:documento`. El sitio todavía muestra el texto de `content/es.ts` y no hay pantalla de edición |

Fuera de la matriz: `POST /api/webhooks/waha` (mensajes de WhatsApp firmados, ver [`whatsapp-waha.md`](whatsapp-waha.md)).

## Facturas de n8n y ejecuciones programadas

El webhook de facturas verifica el cuerpo en crudo, la firma HMAC y la vigencia de la marca de tiempo. Guarda cada aviso en forma idempotente para revisión por el superadministrador. Para ejecutar un agente programado, n8n puede usar un token de agente (`Authorization: Bearer bva_agt_…`) en `/api/agents`, con alcance, vencimiento y revocación. [Flujos y configuración](automatizaciones.md)

## `contactoVerificado`

`POST /api/agents/support/run` rechaza con HTTP 400 el campo `contactoVerificado` enviado por una sesión o un token de agente autorizado. WAHA deriva el contacto del remitente autenticado y ejecuta Atención con acceso al catálogo público de la empresa. [Guía de WAHA](whatsapp-waha.md)

Las ejecuciones del panel conservan la salida, que puede contener datos personales, y un resumen de entrada sin texto libre. Para ejecuciones de IA de WhatsApp, la bitácora conserva un resumen genérico, estado y métricas de consumo. Los mensajes entrantes se guardan en la bandeja de su empresa y se depuran a los 90 días.

## Suscripción vigente (C10)

Las escrituras operativas de `routes/crm.ts` (CRM, agenda, turismo, comercio, cobros y logística), las escrituras de publicaciones y la carga/eliminación de archivos requieren una suscripción `active`, `trialing` o `past_due` cuyo periodo ya haya empezado y haya terminado hace como máximo **5 días de gracia** (`SUBSCRIPTION_GRACE_DAYS`; fecha de Costa Rica, extremos incluidos). La gracia existe porque los pagos se registran a mano en `/admin`: sin ella, quien ya pagó quedaría bloqueado hasta que BVA lo anote. Se consulta por empresa en cada petición. Sin ella la API responde 402 con `code: subscription_inactive`; el panel muestra un aviso y acceso a Plan para el dueño.

La matriz no distingue operaciones por suscripción: el criterio aplicado es cobrar por las escrituras operativas. Todas las lecturas y exportaciones conservan sus permisos previos, incluso sin suscripción. Perfil, consentimientos, exportación de datos, solicitud de baja, suscripciones y pagos quedan disponibles (Ley 8968). Marca y gestión de acceso tampoco se bloquean. La compra y ejecución de agentes mantienen su cobro y licencias independientes.

Archivos adicionales necesarios para C10: cliente HTTP y servicio CRM (conservar el código 402), hook y página del panel, textos de `es.ts`, extracción `scripts/adminCommand.ts` y pruebas/fixtures de CRM y matriz. No se modifican los controladores de logística ni WAHA de C8/C9.
