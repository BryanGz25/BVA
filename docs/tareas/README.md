# Tablero de tareas por agente

Cada tarea tiene una sola persona o agente a cargo. Para que nadie repita trabajo:

- Antes de empezar, confirme aquí que la tarea es suya.
- Al terminar, táchela (`~~…~~`) y anote el PR.
- Rama base: **`develop`** (desde el 02/12 `main` y `develop` quedaron iguales; todos los PR anteriores están integrados).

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
| ~~[C8. WhatsApp: reproceso, consumo y respuestas fijas](codex-8-waha.md)~~ | Codex | `feat/codex-waha` | `wahaService.ts`, `models/waha.ts`, `agents/src/waha*.ts`, migración | hecho por Codex |
| ~~[C9. Logística: borrar y rutas de reparto](codex-9-logistica.md)~~ | Codex | `feat/codex-logistica` | `logisticsController.ts`, `routes/crm.ts`, pantalla de Logística, migración | hecho por Codex, rama feat/codex-logistica |
| ~~[C10. Suscripción vigente y pruebas del script admin](codex-10-suscripcion-admin.md)~~ | Codex | `feat/codex-suscripcion-vigente` | middleware nuevo, rutas de la matriz, `scripts/admin.ts` | hecho por Codex |
| ~~Validación por middleware en el resto de rutas~~ | Claude | `Angel-bryan` | controladores, rutas, `validators/`, `services/` | hecho el 04/12 |
| Cierre de agentes para FWD | Codex | `feat/cierre-agentes` | validador de agentes, pruebas y guion de demo | Cambio de identidad y pruebas locales en la rama. Pendientes las pruebas con proveedor de IA, WAHA y n8n/IMAP de ensayo |
| Separar `es.ts` por página | — | después, en solitario | todo el frontend | En espera |
| `POST /pages`, mapa de flota, expediente de pacientes | equipo | — | — | Falta decisión del equipo |

Las migraciones nuevas van al final de la lista; si dos ramas agregan una, se ordenan al integrar.
