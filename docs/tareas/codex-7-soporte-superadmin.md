# C7 · Bitácora de agentes de todas las empresas y soporte a usuarios (superadmin)

**A cargo:** Codex · **Rama:** `feat/codex-soporte-superadmin` desde `integracion/02-12` · **PR hacia:** `integracion/02-12`

Origen: `docs/roles_y_permisos.md` marca como «Parcial» la bitácora de agentes («Falta la vista agregada para SA») y los usuarios de la empresa («El soporte de SA a los usuarios de una empresa no está»).

## Backend

Rutas dentro del router de `/admin` (que ya exige superadmin), siguiendo MVC y usando solo Sequelize.

- **`GET /api/admin/agent-runs`:**
  - ejecuciones de todas las empresas, con filtros `tenantId`, `agent`, `result` y paginación por `before`, como `listRuns`;
  - **sin el campo `output`**, que puede traer datos personales;
  - incluye el nombre de la empresa.
- **`GET /api/admin/tenants/:id/users`:** usuarios de una empresa (nombre, correo, rol, estado y último ingreso), **sin hash ni secretos**.
- **`POST /api/admin/tenants/:id/users/:userId/password-link`:**
  - genera el enlace de restablecimiento con el servicio que ya existe (`services/passwordReset.ts`) y lo envía por correo;
  - responde 202 **sin devolver el enlace**.
- **`PATCH /api/admin/tenants/:id/users/:userId`** con `{ status: 'active' | 'disabled' }`:
  - al desactivar, cierra sus sesiones como ya hace la gestión de equipo;
  - no se permite desactivar al último dueño activo.
- **Bitácora:** todo cambio queda registrado con `audited(...)`.
- **Pruebas** en `bva-backend/test/`:
  - un usuario de empresa recibe 403;
  - no se ve `output`;
  - el enlace no sale en la respuesta;
  - no se desactiva al último dueño;
  - las sesiones se cierran al desactivar.

## Frontend

- **`/admin` → «Bitácora de agentes»:** sección nueva con los filtros.
- **`/admin` → Empresas → detalle:** bloque «Usuarios» con enviar enlace y activar o desactivar, con confirmación en línea.

## Reglas y cierre

- Reglas de `AGENTS.md`.
- Actualice `docs/roles_y_permisos.md`.
- Al terminar, tache C7 en `docs/tareas/README.md` y en `docs/Estado_del_proyecto_2026-12-01.md`.
