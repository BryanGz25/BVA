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

`POST /api/agents/:slug/run` también acepta `contactoVerificado`: solo debe enviarlo una integración del servidor que haya comprobado el canal, nunca un formulario o un texto que escribe la persona.

Pendiente: pantalla de la bandeja y de reglas fijas, reproceso de mensajes que quedaron `pending` o `processing` tras un reinicio, y registro en `agent_runs` del consumo de estas respuestas.

## Agente WAHA

El agente responde con IA según la función configurada para la empresa, por ejemplo atención al cliente u orientación comercial. Puede consultar el catálogo público si la empresa habilita la herramienta. Una regla de texto activa puede responder directamente a una consulta conocida, como el horario, y ahorrar una llamada al modelo. Cuando ninguna regla coincide, se usa el motor de IA de BVA. Una respuesta de IA requiere un resultado válido y sin escalamiento para enviarse.

`WahaAutomationStore.authorize` debe consultar en el servidor si la empresa tiene el agente WAHA activo y si le pertenece la sesión. La compra o activación del token desde la página principal debe otorgar esa habilitación a la empresa. Validar el token en BVA y guardar la habilitación con su vigencia y revocación. WhatsApp solo aporta el mensaje y la sesión firmada. El token comercial y las credenciales permanecen en BVA.

El almacén autorizado devuelve el rol, las herramientas permitidas y el contexto filtrado por empresa. Si habilita `buscar_catalogo`, el puerto de datos debe exponer únicamente productos, servicios y precios públicos de esa empresa. El rol configurado orienta la respuesta y los permisos de herramientas se aplican en código: en WhatsApp el agente solo puede usar `buscar_catalogo`, nunca datos de clientes.

El almacén carga las reglas activas en orden de prioridad, reclama el mensaje de forma atómica y registra el resultado como `sent`, `review`, `failed`, `disabled` o `uncertain`. Implementar el reclamo como una transición condicional en Supabase o con una transacción en Cloud Firestore. Derivar `review` a una persona y revisar reclamos interrumpidos o resultados inciertos antes de reenviar.

La sesión real de WhatsApp debe conectarla el operador. WAHA es una integración no oficial y su uso puede provocar bloqueos de cuenta. [Eventos de WAHA](https://waha.devlike.pro/docs/how-to/events/) · [Envío de mensajes](https://waha.devlike.pro/docs/how-to/send-messages/) · [WAHA](https://waha.devlike.pro/)
