# C10 · Exigir suscripción vigente y pruebas del script `admin`

**A cargo:** Codex · **Rama:** `feat/codex-suscripcion-vigente` desde `docs/tareas-c8-c10` · **PR hacia:** `develop`

1. **Suscripción vigente:**
   - **Hoy:** las rutas de empresa solo revisan el estado de la empresa, el módulo y las licencias.
   - **Hacer:** lea `docs/roles_y_permisos.md` y la matriz (`routes/matrix.ts` y `routes/crm.ts`) para saber qué rutas deben exigir una suscripción vigente (`subscriptions`: activa o en prueba sin vencer). Cree un middleware `requireActiveSubscription` y aplíquelo a esas rutas.
   - **Sin suscripción vigente:** responde **402** con `code: 'subscription_inactive'`.
   - **Excepciones:** la lectura de los propios datos, la exportación, la baja de cuenta y lo necesario para pagar siguen funcionando. Por ley (8968), la persona siempre puede acceder a sus datos y pedir la baja.
   - La compra de agentes ya tiene su propio cobro: **no** la condicione a esta suscripción.
   - Frontend: ante un 402 con ese `code`, `/panel` muestra un aviso claro con un botón a «Plan».
   - Si la matriz no deja claro qué rutas lo exigen, aplíquelo a las operativas del CRM y explique su criterio en el PR.
2. **Script `admin`** (`src/scripts/admin.ts`):
   - pruebas en `test/` que cubran crear un superadmin, rechazar una contraseña débil o un correo repetido, y cualquier otra acción del script;
   - si hace falta, separe la lógica en una función para poder probarla sin la consola.
3. **Documentación:** actualice `docs/roles_y_permisos.md`.

Reglas de `AGENTS.md`. Al terminar, tache C10 en `docs/tareas/README.md` y las dos líneas en `docs/Estado_del_proyecto_2026-12-01.md`.
