# WhatsApp con WAHA

WAHA se ejecuta como servicio HTTP. El backend de BVA recibe sus webhooks y guarda los mensajes en la base de BVA mediante el contrato `WahaInbox`. El flujo es **WhatsApp → WAHA → backend BVA → base BVA**, sin n8n.

## Código disponible en `bva-agents`

- `receiveWahaWebhook(rawBody, signature, secret, inbox)` verifica el HMAC-SHA512 del cuerpo original, acepta mensajes entrantes con texto de chats individuales y delega su persistencia a `WahaInbox`.
- `WahaInbox.tenantForSession(session)` busca la empresa asociada a la sesión en la configuración de BVA. Cada sesión debe estar vinculada a una sola empresa dentro de la instancia conectada.
- `WahaInbox.insertOnce(message)` debe insertar de forma atómica con la clave única `(tenantId, session, messageId)`. Guarda también `chatId` y `text`. Conviene que la base asigne la fecha de recepción.
- `createWahaClient({ baseUrl, apiKey }).sendText({ session, chatId, text })` envía texto creando una solicitud autenticada a WAHA. El backend debe validar que la sesión y el chat sean de la empresa antes de enviar. Ante un timeout, el resultado puede ser incierto y un reenvío puede duplicar el mensaje.

## Conexión pendiente en el backend

1. Ejecutar WAHA, vincular el número con QR y configurar un webhook para el evento `message` con una clave HMAC. Mantener la clave de API y el secreto HMAC en el servidor.
2. Crear una ruta POST que entregue a `receiveWahaWebhook` los bytes originales y el encabezado `X-Webhook-Hmac`. Limitar el tamaño del cuerpo. Responder 401 para `unauthorized`, 400 para `invalid` y 204 para `stored`, `duplicate` o `ignored`. Ante un fallo de persistencia, responder 5xx para permitir el reintento configurado en WAHA.
3. Implementar `WahaInbox` con la base que se elija. En Supabase, usar una restricción única compuesta y una inserción con manejo de conflicto. En Firebase con Cloud Firestore, usar un ID de documento determinista derivado de los tres campos y una operación de creación condicional. Limitar el acceso a estos datos por empresa.
4. Ejecutar el agente WAHA desde un proceso del backend que consuma la bandeja persistida. Pasar cada mensaje a `runWahaAutomation` junto con el almacén, el cliente WAHA y el `LlmClient` de BVA.

## Agente WAHA

El agente responde con IA según la función configurada para la empresa, por ejemplo atención al cliente u orientación comercial. Puede consultar el catálogo público si la empresa habilita la herramienta. Una regla de texto activa puede responder directamente a una consulta conocida, como el horario, y ahorrar una llamada al modelo. Cuando ninguna regla coincide, se usa el motor de IA de BVA. Una respuesta de IA requiere un resultado válido y sin escalamiento para enviarse.

`WahaAutomationStore.authorize` debe consultar en el servidor si la empresa tiene el agente WAHA activo y si le pertenece la sesión. La compra o activación del token desde la página principal debe otorgar esa habilitación a la empresa. Validar el token en BVA y guardar la habilitación con su vigencia y revocación. WhatsApp solo aporta el mensaje y la sesión firmada. El token comercial y las credenciales permanecen en BVA.

El almacén autorizado devuelve el rol, las herramientas permitidas y el contexto filtrado por empresa. Si habilita `buscar_catalogo`, el puerto de datos debe exponer únicamente productos, servicios y precios públicos de esa empresa. El rol configurado orienta la respuesta y los permisos de herramientas se aplican en código: en WhatsApp el agente solo puede usar `buscar_catalogo`, nunca datos de clientes.

El almacén carga las reglas activas en orden de prioridad, reclama el mensaje de forma atómica y registra el resultado como `sent`, `review`, `failed`, `disabled` o `uncertain`. Implementar el reclamo como una transición condicional en Supabase o con una transacción en Cloud Firestore. Derivar `review` a una persona y revisar reclamos interrumpidos o resultados inciertos antes de reenviar.

La ruta HTTP, los adaptadores de la base, el proceso que consume la bandeja y la sesión real quedan pendientes. WAHA es una integración no oficial y su uso puede provocar bloqueos de cuenta. [Eventos de WAHA](https://waha.devlike.pro/docs/how-to/events/) · [Envío de mensajes](https://waha.devlike.pro/docs/how-to/send-messages/) · [WAHA](https://waha.devlike.pro/)
