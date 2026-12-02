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


## Cierre de C9 (02/12/2026)

~~C9: borrar camiones y conductores, y rutas de reparto~~: hecho por Codex, rama feat/codex-logistica. Commits locales; sin push ni PR, por instrucción del usuario.

- Bajas con auditoría y permiso `manage`: eliminación sin despachos; desactivación con historial. Cerrar un despacho conserva los recursos inactivos.
- `DispatchStop` y `Dispatch.assignedTo`, con migración al final. Las asignaciones antiguas quedan sin responsable hasta que un administrador las asigne.
- `GET/POST /logistics/dispatches/:id/stops`, `PATCH .../stops/reorder` (todos los `ids` una sola vez) y `PATCH .../stops/:stopId` (`status`: `pending`, `delivered` o `failed`). Las escrituras bloquean el despacho y rechazan despachos cerrados.
- El colaborador crea despachos asignados a sí mismo y solo lista/modifica sus despachos y paradas. Lo ajeno responde 404. Un administrador reasigna mediante `PATCH /logistics/dispatches/:id` (`assignedTo`); la pantalla obtiene opciones de `GET /logistics/assignees`.
- Pantalla con confirmación en línea para bajas, paradas ordenadas, altas por pedido o dirección y botones de orden/estado con tokens del tema.
- Archivos auxiliares necesarios: modelos y registro de asociaciones, `crmScope.ts`, controlador de paradas, configuración de Logística, integración en `CrmRowItem`, hook/servicio de rutas, textos y pruebas de esquema/migraciones/CRM/hooks.

Verificaciones:

- `agents`: `npm test`, 69 aprobadas.
- Backend: `npm run typecheck`, `npm test`, `npm run build` aprobados; 168 pruebas aprobadas y 6 de MySQL omitidas por no habilitar la integración.
- Frontend: lint aprobado; Vitest, 51 archivos y 257 pruebas aprobadas.
- `npm run build` del frontend encontró EPERM al escribir `node_modules/.tmp` (junction compartida). Verificación equivalente aprobada sin modificar esa carpeta: `tsc -p tsconfig.app.json --incremental --tsBuildInfoFile ../.c9-app.tsbuildinfo`, lo mismo para `tsconfig.node.json`, y `vite build --configLoader runner`. Vitest también pasó con `--configLoader runner` para evitar un error intermitente de permisos de esbuild al cargar la configuración.
- `git diff --check` aprobado. Sin mapa de flota ni cambios en C8/C10.
