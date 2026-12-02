# Tablero de tareas por agente

Cada tarea tiene una sola persona o agente a cargo. Para que nadie repita trabajo:

- Antes de empezar, confirme aquí que la tarea es suya.
- Al terminar, táchela (`~~…~~`) y anote el PR.
- Rama base desde el 02/12: **`integracion/02-12`** (PR #9, que reúne todo lo anterior). Cuando entre, use `develop`.

| Tarea | A cargo | Rama | Archivos principales | Estado |
| --- | --- | --- | --- | --- |
| ~~Compra de agentes: backend (cobros, cupo, endpoints, pruebas) y `docs/pagos.md`~~ | Claude | `feat/pagos-agentes` | `bva-backend/` (agentCommerce, agentBilling, agentQuota, paymentGateway, agentStore) | hecho por Claude; C4 integrada y probada en el navegador |
| ~~[C4. Compra de agentes: tienda en /panel y ventas en /admin](codex-4-pagos-frontend.md)~~ | Codex | `feat/codex-pagos-frontend` (desde `feat/pagos-agentes`) | `components/panel/PanelAgents*`, `components/admin/LiveAgentSales*`, hooks y servicios nuevos, `es.ts` | hecho por Codex, rama feat/codex-pagos-frontend |
| ~~[C5. Pulir la tienda de agentes y la venta en /admin](codex-5-pulir-tienda.md)~~ | Codex | `feat/codex-pulir-tienda` (desde `feat/pagos-agentes`) | `components/panel/PanelAgent*`, `components/admin/LiveAgentSales*`, `es.ts` | hecho por Codex, rama feat/codex-pulir-tienda |
| ~~[C1. Detalles de las pruebas en navegador](codex-1-detalles-qa.md)~~ | Codex | `fix/codex-detalles-qa` | servicios HTTP del frontend, `LiveAudit`, `LiveSubscriptions`, calculadora, exportación CSV | hecho por Codex, PR #5 |
| ~~[C2. El colaborador ve solo sus clientes y oportunidades](codex-2-colaborador-sus-clientes.md)~~ | Codex | `feat/codex-colaborador-asignados` | controladores y pruebas del CRM | hecho por Codex, PR #6 |
| ~~[C3. Flujo de n8n de facturas por correo](codex-3-n8n-facturas.md)~~ | Codex | `feat/codex-n8n-facturas` | `n8n/workflows/`, `docs/automatizaciones.md` | hecho por Codex, PR #7 |
| ~~[C6. Pantallas de /admin para API que ya existen](codex-6-pantallas-admin.md)~~ | Codex | `feat/codex-pantallas-admin` | `components/admin/Live*` nuevos, hooks, servicios, `es.ts` | hecho por Codex, rama feat/codex-pantallas-admin |
| ~~[C7. Bitácora de agentes global y soporte a usuarios](codex-7-soporte-superadmin.md)~~ | Codex | `feat/codex-soporte-superadmin` | controladores y rutas de `/admin`, pruebas, detalle de empresa | hecho por Codex, rama feat/codex-soporte-superadmin |
| ~~Pruebas contra MySQL real (sesiones, transacciones, cupo, migraciones)~~ | Claude | `test/mysql-real` | `bva-backend/test/mysql/`, script de prueba | hecho por Claude, PR #11; 6/6 en MySQL 8.4 |

Archivos que **nadie más** debe tocar mientras la compra de agentes esté en curso:

- modelos y licencias de agentes (`models/agents.ts`, `models/agentCommerce.ts`);
- `config/payments.ts` y `config/agentCatalog.ts`;
- `components/panel/PanelAgents*.tsx` (los toca solo Codex en C4);
- `components/admin/LiveLicenses.tsx`.

Las migraciones nuevas van al final de la lista; si dos ramas agregan una, se ordenan al integrar.
