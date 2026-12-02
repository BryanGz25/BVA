# Compra de agentes de IA

Cómo funciona la venta de agentes, cómo probarla sin llaves y qué falta para cobrar de verdad con ONVO Pay.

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
| `services/paymentGateway.ts` | Interfaz de pasarela: la simulada y la de ONVO, pendiente |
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

## Para activar ONVO Pay

Hoy la pasarela de ONVO responde **503** en la compra y en el webhook: su documentación no deja claros algunos puntos y no se adivinan. Pasos:

1. **Cuenta de pruebas en ONVO.** Ponga las llaves en `bva-backend/.env`, nunca en el chat ni en Git:
   ```
   PAYMENTS_PROVIDER=onvo
   ONVO_SECRET_KEY=onvo_test_...
   ONVO_PUBLISHABLE_KEY=onvo_test_...
   ONVO_WEBHOOK_SECRET=whsec_...
   ```
2. **Verificar con la cuenta de pruebas:**
   - qué campos pide para crear el cliente;
   - cómo se crea un cobro recurrente y a qué URL vuelve (`redirectUrl` frente a `successUrl`);
   - cuál de los dos formatos de webhook manda y cómo firma;
   - las rutas para consultar un cobro;
   - los dominios que hay que permitir en la CSP del frontend.
3. **Implementar** `onvoGateway` en `services/paymentGateway.ts`:
   - `createCheckout` y `cancelRecurring`;
   - un `parseWebhook` que verifique la firma con el cuerpo crudo y traduzca cada aviso a `GatewayEvent`.
   - Después, en `routes/agentStore.ts`, cambie el 503 por `processGatewayEvent`.
   - Agregue pruebas con avisos firmados reales de la cuenta de pruebas.
4. **Registrar el webhook** en el panel de ONVO: `https://<dominio>/api/webhooks/payments/onvo`. Necesita HTTPS público.
5. **En producción:** llaves `onvo_live_`. La API se niega a arrancar con llaves de prueba en producción, salvo `PAYMENTS_ALLOW_TEST_IN_PRODUCTION=true` en un entorno de ensayo.

## Antes de cobrar de verdad

- [ ] `AGENTS_LLM_API_KEY` configurada. Sin ella los agentes responden 503: no cobre antes.
- [ ] Precios confirmados por BVA (hoy son los propuestos).
- [ ] Texto de contratación revisado por el abogado: cobro recurrente, IVA, cancelación y reembolso. Si cambia, suba `AGENT_TERMS_VERSION`.
- [ ] Factura electrónica revisada con el contador.
