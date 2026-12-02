# C2 · El colaborador ve solo sus clientes y oportunidades

**A cargo:** Codex · **Rama:** `feat/codex-colaborador-asignados` desde `feat/unificar-paneles` · **PR hacia:** `feat/unificar-paneles` (o `develop` si ya entró el PR #4)

Origen: `docs/Estado_del_proyecto_2026-12-01.md`, sección 4, y la matriz de `docs/roles_y_permisos.md`.

## Hoy

- Cualquier usuario con rol `agent` (colaborador) ve y edita todos los clientes y oportunidades de su empresa.
- El modelo ya tiene `assignedTo` en las oportunidades (`bva-backend/src/models/crm.ts`).

## Qué hacer

1. **Rol `agent`:**
   - en listados, detalle, edición y exportación CSV de clientes y oportunidades, solo ve y toca los registros con `assignedTo` igual a su id;
   - en clientes: los que tengan alguna oportunidad, cita, reserva o pedido asignado a él, o los que él creó. Si el modelo no guarda quién creó el cliente, agregue la columna con una migración nueva al final de `migrations/index.ts`, con `null` para los registros viejos.
2. **Roles `owner`, `admin` y `viewer`:** sin cambios.
3. **Al crear una oportunidad:** si quien la crea es un colaborador, queda asignada a él.
4. **Acceso a registros ajenos:** un colaborador que pide un id que no le corresponde recibe **404**, no 403, para no revelar que existe.
5. **El filtro va en el servidor**, en los controladores del CRM, con un `where` de Sequelize. No basta con ocultarlo en el frontend.
6. **Pruebas** en `bva-backend/test/`:
   - colaborador A no ve, no edita y no exporta lo de colaborador B;
   - el dueño ve todo.
7. **Documentación:** actualice la fila correspondiente de `docs/roles_y_permisos.md`.

## No tocar

Archivos de agentes y pagos. No cambie la forma de las respuestas para owner y admin: el frontend depende de ella.
