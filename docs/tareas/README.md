# Tablero de tareas por agente

Cada tarea tiene una sola persona o agente a cargo. Para que nadie repita trabajo:

- Antes de empezar, confirme aquí que la tarea es suya.
- Al terminar, táchela (`~~…~~`) y anote el PR.
- Rama base para todas, mientras no entren los PR #2 y #4: **`feat/unificar-paneles`**. Cuando entren, use `develop`.

| Tarea | A cargo | Rama | Archivos principales | Estado |
| --- | --- | --- | --- | --- |
| Compra de agentes con ONVO Pay (pago simulado en desarrollo) | Claude | `feat/pagos-agentes` | `bva-backend/src/{config,models,controllers,routes}/*agent*`, `*payment*`, migraciones; `components/panel/PanelAgents*`; sección de agentes en `/admin` | En curso |
| [C1. Detalles de las pruebas en navegador](codex-1-detalles-qa.md) | Codex | `fix/codex-detalles-qa` | servicios HTTP del frontend, `LiveAudit`, `LiveSubscriptions`, calculadora, exportación CSV | Pendiente |
| ~~[C2. El colaborador ve solo sus clientes y oportunidades](codex-2-colaborador-sus-clientes.md)~~ | Codex | `feat/codex-colaborador-asignados` | controladores y pruebas del CRM | hecho por Codex, rama feat/codex-colaborador-asignados |
| [C3. Flujo de n8n de facturas por correo](codex-3-n8n-facturas.md) | Codex | `feat/codex-n8n-facturas` | `n8n/workflows/`, `docs/automatizaciones.md` | Pendiente |

Archivos que **nadie más** debe tocar mientras la compra de agentes esté en curso:

- modelos y licencias de agentes (`models/agents.ts`, `models/agentCommerce.ts`);
- `config/payments.ts` y `config/agentCatalog.ts`;
- `components/panel/PanelAgents*.tsx`;
- `components/admin/LiveLicenses.tsx`.

Las migraciones nuevas van al final de la lista; si dos ramas agregan una, se ordenan al integrar.
