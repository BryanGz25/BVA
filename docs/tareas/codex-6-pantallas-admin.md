# C6 · Pantallas de /admin para API que ya existen

**A cargo:** Codex · **Rama:** `feat/codex-pantallas-admin` desde `integracion/02-12` · **PR hacia:** `integracion/02-12`

El backend ya existe y funciona; solo faltan las pantallas. **No toque `bva-backend/`.** Lea los controladores para conocer el formato exacto.

1. **Seguimiento de clientes de BVA:**
   - API: `GET`, `POST` y `PATCH /api/platform/notes` (ver `platformNoteController.ts`).
   - Hacer en `/admin`: sección nueva con la lista filtrable, crear una nota y cambiar su estado.
2. **Consentimientos agregados:**
   - API: `GET /api/admin/consents/summary` (ver `adminConsentController.ts`).
   - Hacer: sección con totales por tipo y por versión.
3. **Agente 16** (análisis de clientes de BVA):
   - API: `POST /api/platform/agents/clients/run` (ver `platformAgentController.ts` y `docs/roles_y_permisos.md`).
   - Hacer: un botón para ejecutarlo y mostrar el resultado. Con 503, explicar que falta configurar la IA.

**Reglas:**
- Las de `AGENTS.md`.
- Cada sección: un componente `Live*.tsx` de menos de 150 líneas, con su hook y su servicio.
- Pestañas nuevas en `adminLive.tabs` y en `SECTIONS` de `LiveAdmin.tsx`.
- Tokens del tema (claro y oscuro) y textos en `es.ts`.
- Pruebas de Vitest de los hooks.
- Al terminar, tache C6 en `docs/tareas/README.md`.

## Cierre

~~C6: pantallas de /admin para API existentes~~: hecho por Codex, rama feat/codex-pantallas-admin.

- Notas: lista por empresa con paginación, creación y edición. El controlador no ofrece un campo de estado.
- Consentimientos: totales por documento y aceptación. El endpoint no ofrece versiones.
- Agente 16: resumen y acciones por empresa, bloqueo de ejecuciones duplicadas y explicación del 503.
- Verificaciones: agentes 69 pruebas; backend typecheck, 161 pruebas y build; frontend lint, 251 pruebas y build.
- Sin cambios de backend, sin push ni PR por instrucción del usuario.
