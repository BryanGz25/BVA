# C4 · Compra de agentes: tienda en /panel y ventas en /admin (frontend)

**A cargo:** Codex · **Rama:** `feat/codex-pagos-frontend` desde `feat/pagos-agentes` · **PR hacia:** `feat/pagos-agentes`

**Reparto con Claude:**
- **Claude** hace el backend (modelos, cobros, cupo, endpoints y pruebas) y `docs/pagos.md`.
- **Codex** hace todo lo visual de este documento.
- El contrato de abajo es fijo. Si necesita algo distinto, **no cambie el backend**: anótelo en el PR.

## Cómo probar sin llaves

En `bva-backend/.env` ponga `PAYMENTS_PROVIDER=simulated` (solo vale con `NODE_ENV=development`). Al comprar, la «pasarela» devuelve `checkoutUrl` = `/panel?tab=agentes&pago=<id de la compra>`. Esa pantalla debe mostrar, **solo cuando `purchase.provider === 'simulated'`**, un recuadro «Pago de prueba» con dos botones:
- Aprobar → `POST /api/agent-store/orders/:id/simulate { outcome: 'paid' }`
- Rechazar → `POST /api/agent-store/orders/:id/simulate { outcome: 'failed' }`

Después se recarga la tienda.

## API de la empresa (sesión con cookie)

Todas responden `{ error, code? }` cuando fallan. Montos en colones, como texto con 2 decimales (`"14900.00"`).

### `GET /api/agent-store` (owner, admin, viewer)

```ts
{
  purchase: { enabled: boolean; provider: 'simulated' | 'onvo' | null; mode: 'test' | 'live' | null }
  taxRate: number                // 13
  termsVersion: string           // se reenvía al comprar
  trial: { available: boolean; days: number; runs: number; used: { agentCode; agentName; endsAt } | null }
  products: Array<{
    id; kind: 'agent' | 'pack' | 'extra_runs'; code; name
    price; tax; total            // sin IVA, IVA, total con IVA (al mes; extra: por bloque)
    currency: 'CRC'
    includedRuns: number         // agente: ejecuciones al mes; extra: por bloque; paquete: 0
    agents: Array<{ code; name; runs }>
    isActive: boolean
  }>
  licensed: Array<{ code; name; source: 'manual' | 'paid' | 'trial' | 'courtesy' }>
  subscriptions: Array<{
    id; kind; productCode; agents: Array<{ code; name }>
    subtotal; tax; total; currency
    status: 'active' | 'grace' | 'paused' | 'cancelled'
    currentPeriodStart; currentPeriodEnd; graceUntil; pausedReason; cancelAtPeriodEnd; cancelledAt; provider
  }>
  orders: Array<{
    id; kind; productCode; agents; quantity; extraRuns; subtotal; tax; total; currency
    status: 'pending' | 'paid' | 'failed' | 'expired' | 'cancelled' | 'refunded' | 'review'
    provider; checkoutUrl: string | null; expiresAt; paidAt; createdAt
  }>
  payments: Array<{ id; orderId; subscriptionId; subtotal; tax; total; currency; status: 'paid' | 'failed' | 'refunded' | 'disputed'; paidAt }>
  quotas: Array<{ agentCode; agentName; source; includedRuns; usedRuns; extraRuns; periodStart; periodEnd }>
}
```

### Comprar y administrar (owner y admin)

- **`POST /api/agent-store/orders`**
  - Cuerpo: `{ kind, code, agentCode?, quantity?, termsAccepted: true, termsVersion }`.
  - Responde **201** `{ order }`. Hay que llevar al cliente a `order.checkoutUrl` con `window.location.assign`.
  - Ejecuciones extra: `kind: 'extra_runs'`, `code: 'extra100'`, `agentCode` y `quantity` de 1 a 10.
  - Errores con `code`:
    - `gateway_disabled` (503): sin pasarela; mostrar «Escríbanos y lo activamos».
    - `gateway_pending` (503): ONVO todavía sin verificar; mismo mensaje.
    - `terms_outdated` (409): recargar la tienda.
- **`POST /api/agent-store/trial`**
  - Cuerpo: `{ agentCode }`.
  - Responde **201** `{ trial: { agentCode, runs, endsAt } }`.
  - Si ya la usó: 409 con `code: 'trial_used'`.
- **`POST /api/agent-store/subscriptions/:id/cancel`** y **`/resume`**: responden `{ subscription }`.
  - `cancel` deja de renovar; el agente sigue hasta `currentPeriodEnd`.
  - `resume` lo deshace.
- **`POST /api/agent-store/orders/:id/simulate`**: cuerpo `{ outcome: 'paid' | 'failed' }`. Solo con la pasarela simulada.

### Al ejecutar un agente

`POST /api/agents/:slug/run` puede responder **402** con `code: 'quota_exhausted'`. Muestre el mensaje y un botón «Comprar ejecuciones extra» que lleve a la tienda.

## API del super administrador

- **`GET /api/admin/agent-sales`** responde:
  ```ts
  {
    purchaseProvider
    summary: { activeSubscriptions; inGrace; paused; monthlyRecurring; revenueThisMonth; aiCostThisMonth; ordersInReview }
    products        // mismo formato que en la tienda, incluidos los inactivos
    subscriptions   // cada uno con tenantId y tenantName
    orders          // cada uno con tenantId, tenantName y reviewReason
    quotas          // cada uno con tenantId y tenantName
  }
  ```
- **`PUT /api/admin/agent-sales/products/:id`**: cuerpo `{ price?, includedRuns?, isActive? }`, con el precio **sin IVA**. Responde `{ product }`.
- **`POST /api/admin/agent-sales/subscriptions/:id/pause`** y **`/resume`**: responden `{ subscription }`.
- **`POST /api/admin/agent-sales/subscriptions/:id/simulate`**: cuerpo `{ outcome: 'paid' | 'failed' }`. Solo con la pasarela simulada; sirve para probar la gracia.
- **`POST /api/admin/agent-sales/courtesy`**: cuerpo `{ tenantId, agentCode, months: 1-12, runs? }`. Responde **201**.

## Qué construir

### 1. `/panel` → pestaña «Agentes de IA» (`components/panel/PanelAgents.tsx`)

Agregue la tienda **arriba** de lo que ya existe (catálogo, ejecuciones, tokens). Cada parte en su propio componente de menos de 150 líneas, con la lógica en un hook (`hooks/useAgentStore.ts`) y la red en `services/agentStoreService.ts`.

- **Prueba gratuita** (si `trial.available`): elegir un agente y probarlo `days` días con `runs` ejecuciones.
- **Catálogo:**
  - agentes sueltos y paquetes, con el precio **con IVA** grande y «₡X + IVA» pequeño;
  - las ejecuciones al mes de cada uno;
  - en los paquetes, qué agentes incluyen y cuánto ahorran frente a comprarlos sueltos.
- **Comprar:**
  - recuadro con el total, la casilla obligatoria «Acepto el cobro mensual recurrente, que puedo cancelar cuando quiera; el agente sigue hasta el fin del periodo pagado»;
  - el botón queda deshabilitado mientras se envía;
  - el viewer ve todo, pero sin botones.
- **Mis agentes:**
  - suscripciones con estado en español: activa, en gracia (pago pendiente hasta X), pausada, cancelada;
  - próximo cobro o «Termina el X» si se canceló;
  - botón cancelar con confirmación en línea (sin `window.confirm`) y botón «Seguir renovando».
- **Consumo:**
  - barra por agente: usadas / incluidas + extra;
  - botón de ejecuciones extra (1 a 10 bloques de 100, con el total con IVA);
  - las de prueba no compran extra.
- **Historial:** compras y pagos. Una compra pendiente muestra «Continuar pago» (`checkoutUrl`).
- **Pago de prueba** con `?pago=<id>`, como se describe arriba.
- **Compra deshabilitada** (`purchase.enabled === false`): botón «Escríbanos para activarlo», que lleva a `/contacto` con el mensaje prellenado. Use el patrón de `PanelModules.tsx`.

### 2. `/admin` → nueva sección «Venta de agentes»

Agréguela a `adminLive.tabs` y a `SECTIONS` en `LiveAdmin.tsx`. Componente `LiveAgentSales.tsx` (divídalo si pasa de 150 líneas), hook `useAdminAgentSales.ts` y servicio `adminAgentSalesService.ts`.

- **Cifras arriba** (`StatTiles`): suscripciones activas, en gracia, pausadas, ingreso mensual recurrente, cobrado este mes, costo de IA este mes y margen (cobrado − costo).
- **Precios:** tabla de productos con precio sin IVA y ejecuciones editables, y activo o inactivo.
- **Suscripciones:** por empresa, con pausar y reactivar. Con la pasarela simulada, además «Simular cobro: aprobado / rechazado».
- **Compras recientes:** resaltar las que están en revisión, con su `reviewReason`.
- **Consumo** por empresa y agente.
- **Regalar un agente:** empresa de una lista (`GET /api/admin/tenants`), agente, meses y ejecuciones opcionales.

## Reglas

- Textos en `content/es.ts`, en bloques nuevos (`agentStore`, `adminAgentSales`). No reordene los existentes.
- Paneles con tokens del tema (`bg-surface`, `text-fg`, `text-dim`, `border-edge`, `bg-subtle`), para que funcionen en modo claro y oscuro. Revise los dos.
- Pruebas con Vitest de los hooks o utilidades:
  - cálculo del ahorro de un paquete;
  - etiqueta de estado;
  - porcentaje de consumo.
- No toque `bva-backend/`.
- Al terminar, tache C4 en `docs/tareas/README.md`.
