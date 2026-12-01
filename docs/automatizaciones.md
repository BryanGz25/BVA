# Automatizaciones (n8n)

Los flujos viven versionados en [`n8n/workflows/`](../n8n/workflows) y se importan en n8n. La API es la fuente de verdad: guarda todo en MySQL y **después** avisa a n8n. Si n8n no está disponible, ningún dato se pierde.

| Flujo | Disparador | Qué hace | Servicios externos | Datos personales | Responsable |
| --- | --- | --- | --- | --- | --- |
| `[BVA] eventos - recibir avisos de la API` | Webhook `POST /webhook/bva-eventos` (`N8N_WEBHOOK_URL`) | Verifica firma y vigencia, descarta repetidos, responde 200. `request.created` avisa al equipo por correo; `tenant.registered` y `deletion.resolved` pasan al flujo de cuentas | SMTP | Nombre y tipo de negocio de quien escribe. No reenvía el mensaje completo ni el teléfono | Equipo BVA |
| `[BVA] cuentas - bienvenida y bajas` | Subflujo (lo llama el anterior) | Empresa nueva: bienvenida al dueño, aviso al equipo y recordatorio a los 3 días. Baja resuelta: confirmación al titular y qué datos se conservan por ley | SMTP | Nombre y correo del dueño o del titular | Equipo BVA |
| `[BVA] finanzas - tipo de cambio diario` | Programado, lunes a viernes 8:00 (Costa Rica) | Consulta el tipo de cambio de referencia del BCCR en la API de Hacienda (5 s de espera, 3 intentos) y lo envía al equipo | api.hacienda.go.cr, SMTP | Ninguno | Equipo BVA |
| `[BVA] sistema - avisar errores de flujos` | Error Trigger | Avisa al equipo del flujo, nodo, mensaje y enlace de la ejecución que falló, sin datos de clientes | SMTP | Ninguno | Equipo BVA |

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
2. Cree la credencial SMTP con el nombre **SMTP BVA**.
3. Importe los cuatro JSON en este orden:
   1. Errores.
   2. Cuentas.
   3. Eventos.
   4. Tipo de cambio.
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
