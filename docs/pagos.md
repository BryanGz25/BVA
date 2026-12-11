# Compra de agentes de IA

Cómo funciona la venta de agentes, cómo probarla sin llaves, qué falta para cobrar de verdad con ONVO Pay y cómo se paga con PayPal (agentes y plan de la plataforma).

## Resumen

| Tema | Regla |
| --- | --- |
| Productos | Agentes sueltos, paquetes y bloques de 100 ejecuciones extra. Precios sin IVA en la tabla `agent_products`, editables en `/admin` → Venta de agentes |
| IVA | Se suma a cada precio (`AGENTS_TAX_RATE`, 13 % por defecto). Los montos los calcula siempre el servidor |
| Cobro | Mensual y recurrente. El cliente cancela cuando quiera y el agente sigue hasta el fin del periodo pagado |
| Activación | **Solo** con el aviso de la pasarela (webhook). Volver del pago en el navegador no activa nada |
| Cobro fallido | `AGENTS_GRACE_DAYS` días de gracia (5) en los que el agente sigue funcionando; después se pausa hasta que pague |
| Cupo | Ejecuciones al mes por agente, aplicadas en el servidor. Al agotarse responde 402 `quota_exhausted`; primero se gastan las del mes y después las extra, que no vencen |
| Prueba gratuita | Una por empresa: un agente, `AGENTS_TRIAL_DAYS` días (14) y `AGENTS_TRIAL_RUNS` ejecuciones (50). Sin tarjeta. No admite extras |
| Licencias anteriores | Las que BVA dio a mano siguen valiendo, ahora con el cupo del catálogo |
| Cortesía | BVA puede regalar un agente de 1 a 12 meses desde `/admin` |

## Cómo probarlo en desarrollo (sin llaves)

1. En `bva-backend/.env`:
   ```
   NODE_ENV=development
   PAYMENTS_PROVIDER=simulated
   ```
   La API se niega a arrancar con `simulated` fuera de desarrollo o pruebas.
2. En `/panel` → Agentes de IA, compre un agente. La «pasarela» vuelve a `/panel?tab=agentes&pago=<id>`, con los botones **Aprobar** y **Rechazar**.
3. Para probar la gracia: en `/admin` → Venta de agentes → la suscripción → «Simular cobro: rechazado». El barrido horario la pausa cuando vence la gracia.
4. Con la pasarela simulada, el barrido renueva solo cada suscripción vigente al llegar al fin de su periodo.

## Piezas del backend

| Archivo | Qué hace |
| --- | --- |
| `config/payments.ts` | Lee y valida las variables. Sin las tres llaves de ONVO, la compra queda deshabilitada |
| `config/agentCatalog.ts` | Paquetes, bloque de extras y versión de los términos (`AGENT_TERMS_VERSION`) |
| `models/agentCommerce.ts` | Productos, compras, suscripciones, pagos, avisos recibidos, cupos, pruebas y clientes de la pasarela |
| `services/paymentGateway.ts` | Interfaz de pasarela (crear el cobro, dejar de renovar y volver a renovar) y la simulada |
| `services/onvo.ts` | ONVO Pay: Checkout, precio recurrente, cancelar y reanudar, firma y traducción de avisos |
| `controllers/paymentWebhookController.ts` | Recibe el webhook de ONVO, verifica la firma y aplica el aviso |
| `services/agentCatalog.ts` | Crea el catálogo que falte (sin pisar lo editado) y calcula los montos con IVA |
| `services/agentCommerce.ts` | Compra, prueba, cancelar, cortesía y lo que ve la tienda |
| `services/agentBilling.ts` | Procesa cada aviso una sola vez y en una transacción; barrido horario |
| `services/agentQuota.ts` | Reserva y devuelve ejecuciones con la fila bloqueada |
| `routes/agentStore.ts` | `/api/agent-store/*`, `/api/admin/agent-sales/*` y `/api/webhooks/payments/:provider` |

El contrato completo de la API está en [`tareas/codex-4-pagos-frontend.md`](tareas/codex-4-pagos-frontend.md).

### Protecciones

- El precio, el IVA y el total nunca se toman del navegador.
- Mientras una compra está abierta no se puede duplicar (`open_key` único). Vence a las `AGENTS_ORDER_TTL_HOURS` horas (24).
- Cada aviso se registra en `payment_events` con su id único: si llega repetido, no se cobra ni se activa dos veces.
- Se rechaza un aviso de otro modo (pruebas o real) o de una compra desconocida. El que llega más viejo que el último aplicado no revierte el estado.
- Un pago que llega con la compra ya vencida no activa nada: la compra queda «en revisión» para BVA.
- Reembolso o disputa: la suscripción se pausa.
- La ejecución reservada se devuelve si el agente no corrió por un fallo que no es del cliente (entrada inválida, IA sin configurar, error del proveedor).
- Nunca se guardan datos de tarjeta.

## ONVO Pay

Programado según la documentación pública (docs.onvopay.com, consultada el 04/12/2026) y comprobado en parte con la cuenta de pruebas de BVA (ver «Comprobado con la cuenta de pruebas»). Las pruebas automáticas, con avisos firmados, están en `test/onvo.test.ts`.

### Cómo cobra

| Compra | En ONVO | Medios de pago |
| --- | --- | --- |
| Agente o paquete (mensual) | Precio `recurring` mensual en CRC con IVA incluido, creado una vez por producto y monto y guardado en `agent_products.provider_prices`. **El primer mes** se paga en la página de Checkout de ONVO (`POST /v1/checkout/sessions/one-time-link` con `priceId`), que lo cobra como pago único y guarda la tarjeta en el cliente de ONVO. **Desde el segundo mes:** al llegar el aviso, BVA crea el cargo recurrente (`POST /v1/subscriptions`) con esa tarjeta y `trialPeriodDays` hasta el fin del mes pagado, para no cobrar doble | Tarjeta (SINPE Móvil no admite cargos recurrentes) |
| Ejecuciones extra | Monto único en la misma página de Checkout | Tarjeta y SINPE Móvil |

- El cliente vuelve a `/panel?tab=agentes&pago=<compra>`. **Volver no activa nada**: solo el aviso firmado.
- Cancelar en la tienda: `POST /v1/subscriptions/{id}` con `cancelAtPeriodEnd: true` (`false` para reanudar). ONVO no avisa la cancelación; el barrido horario de BVA cierra la suscripción al fin del periodo.
- Crear el cargo recurrente (`linkPendingRecurring` en `services/agentBilling.ts`):
  - Corre justo después del aviso de pago y en cada barrido horario, así un fallo de ONVO se reintenta solo.
  - Antes de crear, busca en ONVO uno ya creado para esa suscripción (`metadata.bvaSubscriptionId`), porque crear no es idempotente.
  - No crea nada para una suscripción que se cancela al fin del periodo.
  - Mientras no existe, la suscripción tiene una referencia provisional que termina en `_sub`.
- La renovación de ₡0 con que ONVO registra el periodo de prueba se ignora: no adelanta el mes.
- Montos en la unidad menor: ₡16 837,00 se envía como `1683700`.

### Avisos (webhook firmado)

`POST /api/webhooks/payments/onvo`. La cabecera `X-Onvo-Signature: t=<unix>,v1=<hex>` es el HMAC-SHA256 de `t.cuerpo-crudo` con `ONVO_WEBHOOK_SECRET`. Se acepta con 5 minutos de tolerancia y se compara en tiempo constante; durante una rotación del secreto se aceptan dos `v1`.

| Evento de ONVO | En BVA |
| --- | --- |
| `checkout_session.succeeded` | Compra pagada: activa el agente o suma las extra |
| `subscription_renewal.succeeded` | Renovación cobrada: periodo y cupo nuevos (sale de la gracia) |
| `subscription_renewal.failed` | Gracia de `AGENTS_GRACE_DAYS` días; después se pausa |
| `refund.succeeded` | Reembolso: se pausa |
| `dispute.created` | Disputa: se pausa |
| `payment_intent.*`, `webhook_endpoint.test` y otros | Se ignoran con 200 |

Respuestas:
- 200: también cuando el aviso se ignora o la compra no existe.
- 401: firma inválida. 400: cuerpo inválido.
- 503: ONVO no está configurado. 5xx: falla la base. En los dos casos ONVO reintenta.
- Un aviso de otro modo (pruebas o real) se ignora.

### Comprobado con la cuenta de pruebas (04/12/2026)

- Checkout acepta un precio `recurring`, pero **lo cobra como pago único**: `paymentMode: "payment"`, `subscriptionId: null` y ningún cargo recurrente creado. ONVO rechaza el campo `paymentMode` al crear la sesión ("property paymentMode should not exist"). Por eso BVA crea el cargo recurrente aparte.
- Checkout crea un cliente y **guarda la tarjeta** como método de pago activo del cliente.
- El `metadata` de la sesión se copia a la intención de pago.
- `redirectUrl` es lo que la sesión muestra como `successUrl`, y el cliente vuelve ahí al pagar.

### Por confirmar con la cuenta de pruebas

- Que el cargo recurrente creado con `trialPeriodDays` y la tarjeta guardada cobre al terminar la prueba (para verlo rápido, usar un precio diario).
- Que `refund.succeeded` y `dispute.created` traigan el mismo `paymentIntentId` que guardó la compra.
- Reintentos de renovación: ONVO reintenta 3 veces (~1 día entre intentos) y deja el cargo `unpaid`. BVA pausa al vencer la gracia. Para reactivar a un cliente moroso habrá que cobrar con `POST /v1/subscriptions/{id}/confirm`, que no está programado.

### Para activarlo

1. **Cuenta de pruebas en ONVO.** Las llaves de prueba salen al registrarse. Póngalas en `bva-backend/.env`, nunca en el chat ni en Git:
   ```
   PAYMENTS_PROVIDER=onvo
   ONVO_SECRET_KEY=onvo_test_secret_key_...
   ONVO_PUBLISHABLE_KEY=onvo_test_publishable_key_...
   ONVO_WEBHOOK_SECRET=whsec_...
   ```
2. **Webhook** en ONVO → Desarrolladores → Webhooks (formato firmado):
   - URL: `https://<dominio>/api/webhooks/payments/onvo`, con los eventos de la tabla de arriba.
   - Necesita HTTPS público. Antes del VPS se puede probar con un túnel hacia la API local.
   - Use «Probar conexión».
3. **Prueba de punta a punta:**
   - Comprar un agente con la tarjeta `4242 4242 4242 4242` (rechazo: `4000 0000 0000 0002`).
   - Comprar extra con SINPE Móvil de prueba (`+50688888888`).
   - Cancelar y reanudar desde el panel de BVA, y reembolsar desde el panel de ONVO.
   - Para ver una renovación sin esperar un mes, use temporalmente un precio diario.
4. **Producción:**
   - Completar la afiliación de ONVO y usar llaves `onvo_live_`, con un webhook aparte y su propio `whsec_`.
   - La API se niega a arrancar con llaves de prueba en producción, salvo `PAYMENTS_ALLOW_TEST_IN_PRODUCTION=true` en un entorno de ensayo.

### Validación en producción

Llene una fila por comprobación al validar. **Entorno** dice dónde se probó: `pruebas` (llaves `onvo_test_`),
`ensayo` (producción con `PAYMENTS_ALLOW_TEST_IN_PRODUCTION=true`) o `real` (llaves `onvo_live_`, cobro de
monto mínimo a una tarjeta del equipo, reembolsado después). Solo una fila `real` cuenta para salir a vender.

| Comprobación | Qué mirar | Entorno | Fecha | Resultado / evidencia |
| --- | --- | --- | --- | --- |
| Checkout | La página de ONVO abre con el precio y el IVA correctos y vuelve a `/panel` | | | |
| Aviso firmado | `payment-intent.succeeded` llega con 200; uno con firma alterada da 401 | | | |
| Activación | La licencia queda activa al instante y aparece en la bitácora | | | |
| Cargo recurrente | Tras el aviso, BVA crea `POST /v1/subscriptions` con `trialPeriodDays` hasta el fin del mes pagado | | | |
| Renovación | Con un precio diario temporal: el cargo cobra y la licencia se extiende sin cobro doble | | | |
| Pago rechazado | Tarjeta `4000 0000 0000 0002`: no activa nada y el usuario ve el error | | | |
| Cancelación | Cancelar desde el panel: sigue activa hasta el fin del periodo y el barrido horario la cierra | | | |
| Reembolso | Reembolsar desde ONVO: `refund.succeeded` desactiva la licencia | | | |

Pendiente de código antes de cobrar en volumen: reactivar a un cliente moroso (`POST /v1/subscriptions/{id}/confirm`,
ver «Por confirmar»). Mientras tanto, un moroso vuelve comprando de nuevo.

## PayPal

PayPal se suma a ONVO: si los dos están configurados, el cliente elige en la tienda con cuál paga. Sirve para los agentes **y** para el plan de la plataforma.

### Moneda

PayPal no acepta colones. Se cobra en **dólares**: el total en colones con IVA se divide entre `AGENTS_CRC_PER_USD` (dos decimales, mínimo un centavo; el mismo cálculo en `services/paypal.ts` y en `utils/agentStore.ts` del frontend). El cliente ve el monto en dólares antes de pagar. BVA sigue llevando sus cuentas en colones: el pago se registra con el monto en colones y la compra guarda lo cobrado en `agent_orders.charge_amount` / `charge_currency`. Una suscripción mensual de PayPal queda con el monto en dólares del día en que se contrató, aunque luego cambie el tipo de cambio.

### Cómo cobra

| Compra | En PayPal |
| --- | --- |
| Agente o paquete (mensual) | Suscripción (`/v1/billing/subscriptions`) con un plan mensual en USD creado una vez por producto y monto (caché en `agent_products.provider_prices`, claves `paypal:<modo>:…`). PayPal cobra el primer mes al aprobarla y los siguientes solo |
| Ejecuciones extra | Orden de pago único (`/v2/checkout/orders`), que el servidor captura |
| Plan de la plataforma | Orden de pago único por el siguiente periodo, desde **Facturación** del panel (`POST /api/billing/plan/paypal`). Se puede pagar desde 7 días antes del fin del periodo, y también con la cuenta vencida |

- **Nada se activa por el navegador.** Al volver, el panel llama a `POST /api/agent-store/orders/:id/confirm` o `POST /api/billing/plan/paypal/confirm`, y el servidor le pregunta a PayPal. Así funciona aunque el aviso tarde (o en desarrollo, donde no llega).
- Cada cobro se identifica por su id en PayPal (`capture_…` o `sale_…` en `payment_events`): llegue por el aviso o por el regreso, se aplica una vez.
- Plan pagado: queda en `subscription_payments` con el método `paypal` y la captura como referencia, y el plan pasa al siguiente periodo. Si el periodo pagado ya no es el vigente (pagó dos veces), queda «por confirmar» para que BVA lo resuelva.
- Cancelar la renovación en la tienda **suspende** la suscripción en PayPal y «seguir renovando» la reactiva. Si el cliente la cancela desde su cuenta de PayPal, el agente sigue hasta el fin del mes pagado.
- Reembolso o disputa: el agente se pausa (como con ONVO) y el pago del plan queda rechazado para que BVA lo revise.

### Configurarlo

1. En [developer.paypal.com](https://developer.paypal.com) → Apps & Credentials, cree una app (Sandbox para probar, Live para cobrar).
2. En la app, agregue un webhook a `https://<api>/api/webhooks/payments/paypal` con los eventos `CHECKOUT.ORDER.APPROVED`, `PAYMENT.CAPTURE.COMPLETED`, `PAYMENT.CAPTURE.DENIED`, `PAYMENT.CAPTURE.REFUNDED`, `PAYMENT.SALE.COMPLETED`, `PAYMENT.SALE.REFUNDED`, `BILLING.SUBSCRIPTION.PAYMENT.FAILED`, `BILLING.SUBSCRIPTION.CANCELLED`, `BILLING.SUBSCRIPTION.EXPIRED` y `CUSTOMER.DISPUTE.CREATED`.
3. En `bva-backend/.env`: `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID` (el id del webhook del paso 2) y `PAYPAL_MODE=sandbox` o `live`. Van las tres juntas; en producción se exige `live`.
4. Pruebe con una cuenta personal de Sandbox (Testing Tools → Sandbox Accounts).

El aviso se verifica con la API de PayPal (`/v1/notifications/verify-webhook-signature`) sobre el cuerpo original. Las pruebas automáticas, con una PayPal simulada, están en `bva-backend/test/paypal.test.ts`.

## Antes de cobrar de verdad

- [ ] `AGENTS_LLM_API_KEY` configurada. Sin ella los agentes responden 503: no cobre antes.
- [ ] Precios confirmados por BVA (hoy son los propuestos).
- [ ] Texto de contratación revisado por el abogado: cobro recurrente, IVA, cancelación y reembolso. Si cambia, suba `AGENT_TERMS_VERSION`.
- [ ] Factura electrónica revisada con el contador.
