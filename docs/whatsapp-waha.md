# WhatsApp con WAHA

WAHA se ejecuta como servicio HTTP. El backend de BVA recibe sus webhooks y guarda los mensajes en la base de BVA mediante el contrato `WahaInbox`. El flujo es **WhatsApp → WAHA → backend BVA → base BVA**, sin n8n.

## Código disponible en `bva-agents`

- `receiveWahaWebhook(rawBody, signature, secret, inbox)` verifica el HMAC-SHA512 del cuerpo original, acepta mensajes entrantes con texto de chats individuales y delega su persistencia a `WahaInbox`.
- `WahaInbox.tenantForSession(session)` busca la empresa asociada a la sesión en la configuración de BVA. Cada sesión debe estar vinculada a una sola empresa dentro de la instancia conectada.
- `WahaInbox.insertOnce(message)` debe insertar de forma atómica con la clave única `(tenantId, session, messageId)`. Guarda también `chatId` y `text`. Conviene que la base asigne la fecha de recepción.
- `createWahaClient({ baseUrl, apiKey }).sendText({ session, chatId, text })` envía texto creando una solicitud autenticada a WAHA. El backend debe validar que la sesión y el chat sean de la empresa antes de enviar. Ante un timeout, el resultado puede ser incierto y un reenvío puede duplicar el mensaje.

## Conexión en el backend (`bva-backend`)

Está implementada con MySQL y el ORM. Queda apagada hasta configurar las variables.

| Variable | Para qué |
| --- | --- |
| `WAHA_WEBHOOK_SECRET` | Clave HMAC del webhook (24+ caracteres). Sin ella la ruta no existe |
| `WAHA_SESSIONS` | `sesion:identificador-de-empresa`, separadas por comas. Cada sesión pertenece a una sola empresa |
| `WAHA_BASE_URL` y `WAHA_API_KEY` | API de WAHA para responder. Sin ellas los mensajes solo se guardan |
| `RATE_LIMIT_WAHA` | Peticiones por minuto e IP en el webhook (300) |

1. Ejecute WAHA, vincule el número con QR y configure el webhook del evento `message` hacia `POST /api/webhooks/waha` con la misma clave HMAC.
2. La ruta lee el cuerpo en crudo (tope de 64 kB), verifica `X-Webhook-Hmac` y responde 401, 400 o 204. Un fallo al guardar responde 5xx para que WAHA reintente. Es la única ruta sin la comprobación de `Origin`.
3. La bandeja es la tabla `waha_messages`, con índice único `(tenant_id, session, message_id)`. Los mensajes se borran a los 90 días.
4. Después de contestar el webhook, el backend responde con `runWahaAutomation` si la empresa está activa, tiene el módulo de agentes y licencia vigente del agente `atencion`. Máximo 20 respuestas por minuto y empresa; el resto queda en `review`.

El número de un chat `@c.us`, probado por la firma de WAHA, se entrega al agente como `contactoVerificado`. En WhatsApp las herramientas siguen limitadas al catálogo público.

`POST /api/agents/support/run` rechaza con HTTP 400 el campo `contactoVerificado` enviado por una sesión o un token de agente autorizado. El webhook de WAHA deriva la identidad de la sesión y el remitente autenticados.

La bandeja y las reglas fijas se administran desde **WhatsApp** en `/panel`. Cada respuesta con IA registra consumo y duración en `agent_runs`. Al reiniciar se retoman los mensajes `pending`. Los mensajes que quedaron en `processing` pasan a `uncertain` para revisión humana.

## Agente WAHA

El agente responde con IA según la función configurada para la empresa, por ejemplo atención al cliente u orientación comercial. Puede consultar el catálogo público si la empresa habilita la herramienta. Una regla de texto activa puede responder directamente a una consulta conocida, como el horario, y ahorrar una llamada al modelo. Cuando ninguna regla coincide, se usa el motor de IA de BVA. Una respuesta de IA requiere un resultado válido y sin escalamiento para enviarse.

`WahaAutomationStore.authorize` verifica en el servidor la asociación de la sesión, el estado de la empresa, el módulo y la licencia. WhatsApp aporta el mensaje y la sesión firmada. Las credenciales permanecen en BVA.

El almacén autorizado devuelve el rol, las herramientas permitidas y el contexto filtrado por empresa. Si habilita `buscar_catalogo`, el puerto de datos debe exponer únicamente productos, servicios y precios públicos de esa empresa. El rol configurado orienta la respuesta y los permisos de herramientas se aplican en código: en WhatsApp el agente solo puede usar `buscar_catalogo`, nunca datos de clientes.

El almacén carga las reglas en orden de creación, reclama el mensaje con una actualización condicional en MySQL y registra el resultado como `sent`, `review`, `failed`, `disabled` o `uncertain`. Derive `review` a una persona y compruebe si el destinatario recibió un mensaje `uncertain` antes de reenviar.

## Prueba en una sesión de ensayo

1. Cree una regla para el texto «horario» y escriba desde un número de prueba autorizado. Compruebe una respuesta y el estado `sent` en la bandeja. La regla fija no consume una ejecución de IA.
2. Envíe una consulta de catálogo y una queja. Compruebe el registro de consumo para la ejecución de IA y el estado `review` de la queja escalada.
3. Repita en ensayo el mismo evento firmado con el mismo identificador. Compruebe que aparece una sola fila y que se envía una sola respuesta.
4. Simule un envío interrumpido y reinicie. Compruebe la transición de `processing` a `uncertain` y confirme que el destinatario no recibe otro mensaje. Compruebe también que un mensaje que seguía en `pending` se toma al arrancar.

La sesión real de WhatsApp debe conectarla el operador. WAHA es una integración no oficial y su uso puede provocar bloqueos de cuenta. [Eventos de WAHA](https://waha.devlike.pro/docs/how-to/events/) · [Envío de mensajes](https://waha.devlike.pro/docs/how-to/send-messages/) · [WAHA](https://waha.devlike.pro/)
