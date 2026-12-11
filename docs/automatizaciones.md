# Automatizaciones (n8n)

Los flujos viven versionados en [`n8n/workflows/`](../n8n/workflows) y se importan en n8n. La API es la fuente de verdad: guarda todo en MySQL y **después** avisa a n8n. Si n8n no está disponible, ningún dato se pierde.

| Flujo | Disparador | Qué hace | Servicios externos | Datos personales | Responsable |
| --- | --- | --- | --- | --- | --- |
| `[BVA] eventos - recibir avisos de la API` | Webhook `POST /webhook/bva-eventos` (`N8N_WEBHOOK_URL`) | Verifica firma y vigencia, descarta repetidos, responde 200. `request.created` avisa al equipo por correo; `request.message` avisa al equipo que la persona escribió en /seguimiento; `request.reply` avisa a la persona que tiene respuesta (con enlace a /seguimiento); `tenant.registered` y `deletion.resolved` pasan al flujo de cuentas | SMTP | Nombre y tipo de negocio de quien escribe; el correo de la persona solo para avisarle de una respuesta. No reenvía mensajes ni el teléfono | Equipo BVA y la persona que hizo la solicitud |
| `[BVA] cuentas - bienvenida y bajas` | Subflujo (lo llama el anterior) | Empresa nueva: bienvenida al dueño, aviso al equipo y recordatorio a los 3 días. Baja resuelta: confirmación al titular y qué datos se conservan por ley | SMTP | Nombre y correo del dueño o del titular | Equipo BVA |
| `[BVA] finanzas - tipo de cambio diario` | Programado, lunes a viernes 8:00 (Costa Rica) | Consulta el tipo de cambio de referencia del BCCR en la API de Hacienda (5 s de espera, 3 intentos) y lo envía al equipo | api.hacienda.go.cr, SMTP | Ninguno | Equipo BVA |
| `[BVA] sistema - avisar errores de flujos` | Error Trigger | Avisa al equipo del flujo, nodo, mensaje y enlace de la ejecución que falló, sin datos de clientes | SMTP | Ninguno | Equipo BVA |
| `[BVA] facturas - recibir por correo` | Buzón IMAP, adjuntos PDF/XML | Lee XML de Hacienda o texto PDF y envía `invoice.received` firmado a la API, que lo guarda en facturas recibidas | IMAP, API BVA | Emisor, cédula y datos de factura; texto del PDF | Equipo BVA |

## Seguridad del aviso de la API

La API firma cada aviso así (ver `bva-backend/src/utils/automation.ts`):

- `X-BVA-Timestamp`: segundos Unix.
- `X-BVA-Signature`: `sha256=` + HMAC-SHA256 en hex de `` `${timestamp}.${cuerpo}` `` con `N8N_WEBHOOK_SECRET`.
- Cuerpo JSON: `{ id, event, at, data }`. El `id` es único por aviso.

El nodo «Verificar firma y datos»:

- Recalcula la firma sobre el cuerpo crudo y la compara en tiempo constante.
- Rechaza los avisos con más de 5 minutos de diferencia (responde 401).
- Rechaza los cuerpos incompletos (responde 400).
- Ignora los `id` ya procesados, para que un reintento no mande dos correos.

## Instalar en una instancia de n8n

1. Configure en el servidor de n8n las variables de entorno. `docker-compose.yml` ya las define:
   - `NODE_FUNCTION_ALLOW_BUILTIN=crypto`.
   - `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`.
   - `BVA_WEBHOOK_SECRET`, con el mismo valor que `N8N_WEBHOOK_SECRET` de la API.
   - `BVA_TEAM_EMAIL`.
   - `BVA_MAIL_FROM`.
   - `BVA_SITE_URL`: URL pública del sitio, sin barra final (el compose usa `VITE_SITE_URL`). El correo que avisa a la persona que BVA le respondió enlaza a `/seguimiento/`; sin ella, el correo nombra la página sin enlace.
2. Cree la credencial SMTP con el nombre **SMTP BVA**.
3. Importe los cinco JSON en este orden:
   1. Errores.
   2. Cuentas.
   3. Eventos.
   4. Tipo de cambio.
   5. Facturas por correo (`bva-facturas-por-correo.json`).
4. Ajuste los identificadores de los flujos:
   - En «eventos», nodo «Ejecutar flujo de cuentas», elija el flujo de cuentas (en el JSON dice `CAMBIAR_ID_DEL_FLUJO_DE_CUENTAS`).
   - En la configuración de cada flujo, elija como **Error Workflow** el flujo de errores (en el JSON dice `CAMBIAR_ID_DEL_FLUJO_DE_ERRORES`).
5. Reasigne la credencial SMTP en los nodos de correo y active los flujos.
6. En la API, ponga `N8N_WEBHOOK_URL` con la URL de producción del webhook (`…/webhook/bva-eventos`) y `N8N_WEBHOOK_SECRET`.

## Cómo probarlo

- **Entrada válida:** cree una solicitud desde `/contacto` en el entorno de pruebas. Debe llegar el correo «Nueva solicitud …».
- **Firma inválida o vencida:** un `curl` sin cabeceras al webhook debe responder 401.
- **Aviso repetido:** reenvíe el mismo cuerpo firmado. Debe responder 200 sin enviar un segundo correo.
- **Servicio caído:** apague el SMTP de pruebas. Debe llegar el aviso del flujo de errores en cuanto el SMTP vuelva, o quedar registrado en la ejecución.
- **Tipo de cambio:** ejecute el flujo manualmente y revise el correo.

## Antes de subir cambios de un flujo

Exporte el flujo desde n8n y reemplace su JSON en `n8n/workflows/`. Revise que no tenga:

- URLs de producción.
- Datos fijados (pinned data).
- Correos o teléfonos reales.

Haga commit con el formato `feat(n8n): …`.

## Facturas por correo (C3)

Configure una credencial **IMAP BVA** (id `CAMBIAR`) con TLS y un buzón dedicado. El disparador descarga adjuntos de INBOX y marca los correos como leídos al recibirlos; cada PDF o XML genera un evento independiente. Los adjuntos de otros tipos se ignoran. Asigne `CAMBIAR_ID_DEL_FLUJO_DE_ERRORES` al flujo de errores existente. Los errores detienen la ejecución y activan ese flujo; no se incluyen contenidos de facturas en los mensajes de error propios.

Variables en el servidor de n8n (agregue las que falten a su instalación y reinicie):

- `BVA_API_URL`: origen de la API sin barra final, por ejemplo `http://api:3000` en una red interna, o HTTPS fuera de ella. Verifique el puerto de su instalación.
- `BVA_WEBHOOK_SECRET`: el mismo `N8N_WEBHOOK_SECRET` de la API.
- `NODE_FUNCTION_ALLOW_BUILTIN=crypto` y `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`, como en los otros flujos.

El HTTP POST usa `/api/webhooks/n8n/facturas`, con el cuerpo crudo JSON `{ id, event: "invoice.received", at, data }` y las cabeceras HMAC y timestamp descritas arriba. Se firma exactamente el texto que se envía, sin volver a serializarlo. La API acepta hasta cinco minutos de diferencia de reloj y responde 202, 401 por firma inválida/vencida y 400 por datos inválidos. El endpoint solo está disponible con `N8N_WEBHOOK_SECRET` configurado.

`data` contiene `format`, `issuer`, `taxId`, `number`, `date`, `total` y `currency`. El XML se convierte con el nodo XML de n8n, admite prefijos de espacio de nombres y toma los campos de FacturaElectronica, TiqueteElectronico, FacturaElectronicaCompra o FacturaElectronicaExportacion. El límite de XML es 1 MB; se rechazan DTD y entidades. El PDF se extrae como `text` (hasta 50 000 caracteres) y sus campos estructurados quedan en `null` para revisión posterior; el texto completo se guarda con la factura. No hay OCR: un PDF escaneado sin texto falla y requiere procesamiento previo.

La API guarda cada factura en la tabla `received_invoices` (estado `pending`) y registra en `AuditLog` solo el evento (id del aviso y formato), no su contenido. Es el buzón de BVA: las facturas no pertenecen a una empresa cliente y las revisa el super administrador con `GET /api/platform/invoices?status=pending`, `GET /api/platform/invoices/:id` (incluye el texto del PDF) y `PATCH /api/platform/invoices/:id` con `{ status: "reviewed" | "discarded" | "pending" }`. No crea una factura contable ni un StoredFile, porque el buzón no aporta el archivo original. **Deduplicación:** el `id` del aviso sale del contenido de la factura (`xml-` + SHA-256 de cédula del emisor y consecutivo de Hacienda; `pdf-` + SHA-256 del texto), no de la ejecución. La misma factura siempre da el mismo `id`: si n8n repite el envío, si el proveedor manda el correo dos veces o si se reprocesa, la API responde 202 con `duplicate: true` sin crear otra fila.

**Reintentos:** «Enviar a BVA» reintenta 5 veces cada 5 s (cubre un despliegue o un reinicio de la API). Los reintentos reusan la firma, que vale 300 s. Si todos fallan, la ejecución falla y avisa el flujo de errores.

**Recuperar una factura que no llegó.** El disparador marca el correo como leído al recibirlo, antes del POST, y el flujo no guarda los datos de ejecuciones fallidas. Por eso se reprocesa desde el buzón:

1. El flujo de errores avisa con el nombre del flujo y la hora. Busque en el buzón los correos de esa hora.
2. Corrija la causa (API caída, secreto distinto, XML incompleto).
3. Marque esos correos como **no leídos**. En la siguiente consulta el disparador los vuelve a leer.
4. Revise en `/admin` → facturas recibidas que estén las facturas. Las que ya habían entrado responden `duplicate: true` y no se duplican.

Esto se prueba en el paso 6 de abajo.

Prueba en una instalación de n8n:

1. Importe el JSON, reasigne IMAP y Error Workflow, configure las variables y active el flujo.
2. Envíe un XML de prueba de Hacienda: compruebe los seis campos y un evento `invoice.received` en la bitácora (HTTP 202).
3. Envíe un PDF con texto: compruebe `format: pdf`, el texto y los campos pendientes en `null`. Pruebe varios adjuntos y un correo sin PDF/XML.
4. Pruebe XML incompleto, PDF escaneado y API inaccesible en una ejecución de producción: debe activarse el flujo de errores. n8n no activa Error Workflow en ejecuciones manuales.
5. Cambie temporalmente el secreto de prueba: la API debe responder 401 sin guardar. Restaure el secreto. Envíe un cuerpo mal formado firmado: debe responder 400.
6. Entrega fallida y recuperación: detenga la API (`docker compose stop api`) y envíe un XML. Tras los 5 reintentos debe llegar el aviso de error. Levante la API, marque el correo como no leído y compruebe que la factura aparece una sola vez. Repita el marcado: debe responder `duplicate: true`.

El flujo no conserva datos de ejecuciones exitosas, fallidas ni manuales en su configuración exportada; revise también las políticas de retención del buzón y de la bitácora. La validación automatizada del JSON, sus conexiones, extracción y firma está en `bva-backend/test/invoiceWorkflow.test.ts` y `bva-backend/test/invoiceWebhook.test.ts`. La importación y conexión real a IMAP/PDF requieren la instancia de n8n y sus credenciales.

Este circuito atiende el buzón global de BVA y termina en **Facturas recibidas** de `/admin`. El agente Facturas se ejecuta desde el panel de una empresa con su propio texto o XML. Para comprobar los dos recorridos, use el [guion de entrega](agentes/Guion_de_demo_FWD.md).

Referencia del disparador: [documentación oficial de IMAP de n8n](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.emailimap/).

## Agentes programados

Once flujos ejecutan agentes sin que nadie entre al panel. Todos llaman a `POST /api/agents/:slug/run` por la red interna (`BVA_API_URL`) con un **token de agente** de la empresa (`Authorization: Bearer bva_agt_…`) y mandan el resultado por correo en texto legible. Cada ejecución queda en la bitácora del panel con origen «Automatización» y cuenta en el cupo mensual de la empresa; por eso el nodo HTTP no reintenta.

| Flujo | Cuándo | Agente | Qué recibe la empresa |
| --- | --- | --- | --- |
| Confirmación de citas | Todos los días 17:00 | `appointments` (citas de mañana) | Mensajes listos para copiar a WhatsApp, con la hora de Costa Rica |
| Cobros semanal | Lunes 8:00 | `collections` | Recordatorios redactados y el total vencido por moneda |
| Alertas de inventario | Lunes a sábado 7:00 | `inventory` | Productos por reponer y sin movimiento (solo si hay) |
| Seguimiento de prospectos | Martes 9:00 | `sales` | Prospectos dormidos con siguiente paso y mensaje sugerido |
| Facturas de la empresa | Cada correo nuevo (IMAP) | `invoices` | Datos de la factura (XML de Hacienda o texto del correo) y si cuadran |
| Salud de clientes (interno) | Lunes 9:00 | `clients`, con token de la empresa de BVA | Al equipo de BVA: riesgo por empresa cliente y acción sugerida |
| Informe semanal del negocio | Lunes 7:00 | `analytics` (últimas 2 semanas) | La semana pasada frente a la anterior: ventas, prospectos y citas |
| Cierre contable mensual | Día 1, 8:00 | `accounting` (mes anterior) | Ingresos, impuestos, inconsistencias y acciones para el cierre |
| Rutas del día | Lunes a sábado 6:00 | `logistics` | Rutas por camión y conductor; lo sin asignar (solo si hay despachos) |
| Ocupación de la semana | Lunes 8:00 | `bookings` (próximos 7 días) | Ocupación, huecos y promociones sugeridas |
| Publicaciones de la semana | Viernes 14:00 | `social` (tema en «Configuración») | Publicaciones propuestas; no publica nada |

Los agentes de consulta (atención, documentos, cumplimiento, recursos humanos y multimedia) no tienen flujo programado: responden cuando alguien les pregunta, y atención ya contesta sola por WhatsApp.

Los flujos **nunca escriben a los clientes finales**: entregan los borradores a la empresa, y lo que el agente marca «para revisión» (por ejemplo, un cobro en tono firme) se aprueba en el panel. Si el resultado no trae nada que avisar, no se envía correo.

Para activar uno por empresa: duplicar el flujo, poner su correo en «Configuración», crear su credencial Header Auth «Token de agente BVA» con el token que la empresa genera en Panel → Agentes → Tokens (solo con ese agente) y activarlo. Se importan apagados.

