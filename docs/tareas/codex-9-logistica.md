# C9 · Logística: borrar camiones y conductores, y rutas de reparto

**A cargo:** Codex · **Rama:** `feat/codex-logistica` desde `docs/tareas-c8-c10` · **PR hacia:** `develop`

Código actual:
- rutas `/api/logistics/*` en `bva-backend/src/routes/crm.ts`;
- controlador en `controllers/logisticsController.ts`;
- pantalla en `/panel` → Logística (`components/crm/`).

1. **Borrar camiones y conductores:**
   - `DELETE /api/logistics/vehicles/:id` y `DELETE /api/logistics/drivers/:id`, con los mismos permisos que crear (`manage`);
   - si tienen despachos, **no se borran**: quedan inactivos, para conservar el historial, y la respuesta lo dice;
   - si no tienen despachos, se borran;
   - con bitácora (`auditedWrite`).
2. **Rutas de reparto:**
   - un despacho puede tener varias paradas ordenadas (pedido o dirección, orden y estado de cada parada);
   - modelo nuevo con su migración al final de `migrations/index.ts`;
   - endpoints para crear, reordenar y marcar cada parada como entregada o fallida.
   - El colaborador solo ve y toca los despachos asignados a él. Respete el filtro de C2 (`controllers/crmScope.ts`) y el patrón de 404 para lo ajeno.
3. **Pantalla:**
   - en `/panel` → Logística: borrar o desactivar con confirmación en línea;
   - vista de la ruta de un despacho con sus paradas en orden y botones para reordenar y cambiar el estado.
   - Tokens del tema (claro y oscuro).
4. **Pruebas:** backend (borrado con y sin historial, orden de paradas, aislamiento entre empresas y entre colaboradores) y Vitest de los hooks.

Reglas de `AGENTS.md`. **No** haga el mapa de flota (`/fleet/positions`): falta una fuente de GPS y es decisión del equipo. Al terminar, tache C9 en `docs/tareas/README.md` y lo que corresponda en `docs/Estado_del_proyecto_2026-12-01.md`.
