# WhatsApp con WAHA

WAHA se ejecuta como servicio HTTP. El backend de BVA recibe sus webhooks y guarda los mensajes en la base de BVA mediante el contrato `WahaInbox`. El flujo es **WhatsApp → WAHA → backend BVA → base BVA**, sin n8n.

## Código disponible en `bva-agents`

- `receiveWahaWebhook(rawBody, signature, secret, inbox)` verifica el HMAC-SHA512 del cuerpo original, acepta mensajes entrantes con texto de chats individuales y delega su persistencia a `WahaInbox`.
- `WahaInbox.tenantForSession(session)` busca la empresa asociada a la sesión en la configuración de BVA. Cada sesión debe estar vinculada a una sola empresa dentro de la instancia conectada.
- `WahaInbox.insertOnce(message)` debe insertar de forma atómica con la clave única `(tenantId, session, messageId)`. Guarda también `chatId` y `text`. Conviene que la base asigne la fecha de recepción.
- `createWahaClient({ baseUrl, apiKey }).sendText({ session, chatId, text })` envía texto creando una solicitud autenticada a WAHA. El backend debe validar que la sesión y el chat sean de la empresa antes de enviar. Ante un timeout, el resultado puede ser incierto y un reenvío puede duplicar el mensaje.

## Servicio de WhatsApp por empresa

WhatsApp se vende como servicio aparte: ₡9 900 al mes sin IVA por empresa (precio propuesto, editable por empresa en `/admin`). Las respuestas con IA consumen las ejecuciones del agente `atencion`, que se cobra aparte. Hasta que la pasarela esté aprobada, BVA cobra la mensualidad a mano.

1. **BVA activa el servicio** en `/admin` → empresa → pestaña **WhatsApp**: activar, mensualidad y función del bot.
2. **Se conecta el número** desde esa misma pestaña o desde `/panel` → **WhatsApp** (dueño o administrador). Al tocar «Conectar número» aparece un QR. En el teléfono: WhatsApp → Dispositivos vinculados → Vincular un dispositivo. Use un número dedicado al negocio.
3. **Función del bot**: atención al cliente u orientación comercial y cotizaciones con los precios del catálogo. En ambos casos solo puede usar `buscar_catalogo`.
4. Al desactivar el servicio, el número se desvincula en WAHA y los mensajes de esa sesión se ignoran.

Cada empresa tiene una sola sesión de WAHA, `bva-<id de la empresa>`, guardada en `waha_sessions`. Esa tabla decide de quién es un mensaje firmado. La empresa de BVA (plataforma) usa su bot sin licencia ni cupo, igual que sus agentes internos.

## Chats en `/panel`

La pestaña **WhatsApp** de `/panel` muestra las conversaciones como WhatsApp Business. La ven el dueño, el administrador y el colaborador; el auditor no la ve.

- **Lista de chats** a la izquierda, con el nombre que da WhatsApp (o el número), el último mensaje y cuántos esperan a una persona.
- **Conversación** a la derecha. Cada mensaje muestra quién lo escribió: el cliente, el bot, una persona desde el panel o alguien desde el teléfono. En un mensaje del cliente que el bot no respondió se ve el motivo.
- **Responder** desde el panel envía por el número de la empresa. Al hacerlo, el bot queda **en pausa en ese chat** y lo pendiente se marca atendido. El botón «Reactivar el bot» lo vuelve a encender.
- **Adjuntos** (fotos, audios, documentos): se guardan con un aviso, se ven en el teléfono y quedan en `review` para una persona.
- La pantalla se relee sola cada pocos segundos. El historial empieza cuando se conecta el número.

WAHA envía el evento `message.any` (entrantes y salientes). Lo que sale del número se guarda una sola vez: la respuesta del bot o del panel se registra al enviarla, y su eco de WAHA se descarta (mismo texto en el mismo chat en 2 minutos). La bitácora guarda que alguien respondió o pausó el bot, nunca el texto. La pausa de cada chat vive en `waha_chats` y se borra con los mensajes a los 90 días.

## Servidor (`docker-compose.yml`)

WAHA corre como servicio `waha` (imagen `devlikeapro/waha`, edición gratuita con números ilimitados, motor GOWS sin navegador). No publica puertos: solo la API le habla por la red interna. Las sesiones vinculadas viven en el volumen `waha-sessions`, así que un reinicio no pide otro QR.

| Variable (`deploy/.env`) | Para qué |
| --- | --- |
| `WAHA_WEBHOOK_SECRET` | Clave HMAC con la que WAHA firma cada evento (24+ caracteres). Obligatoria |
| `WAHA_API_KEY` | Clave de la API de WAHA, que solo usa la API de BVA. Obligatoria |
| `WAHA_SESSIONS` | Opcional: `sesion:identificador-de-empresa` para fijar una sesión a mano |
| `RATE_LIMIT_WAHA` | Peticiones por minuto e IP en el webhook (300) |

`generar-env.sh` crea las dos claves. `WAHA_BASE_URL` (`http://waha:3000`) la fija docker-compose.

1. WAHA envía el evento `message.any` a `POST /api/webhooks/waha` (red interna). La ruta lee el cuerpo en crudo (tope de 64 kB), verifica `X-Webhook-Hmac` y responde 401, 400 o 204. Un fallo al guardar responde 5xx para que WAHA reintente. Es la única ruta sin la comprobación de `Origin`.
2. La bandeja es la tabla `waha_messages`, con índice único `(tenant_id, session, message_id)`. Los mensajes se borran a los 90 días.
3. Después de contestar el webhook, el backend responde con `runWahaAutomation` si la empresa está activa, tiene el módulo de agentes y licencia vigente del agente `atencion`. Máximo 20 respuestas por minuto y empresa; el resto queda en `review`.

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
