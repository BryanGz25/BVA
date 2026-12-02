# C8 · WhatsApp (WAHA): reproceso, consumo y respuestas fijas

**A cargo:** Codex · **Rama:** `feat/codex-waha` desde `docs/tareas-c8-c10` · **PR hacia:** `develop`

Código actual: `bva-backend/src/services/wahaService.ts`, `models/waha.ts`, `agents/src/waha.ts` y `agents/src/waha-agent.ts`. Pruebas: `test/waha.test.ts`.

1. **Reproceso al arrancar:**
   - los mensajes que quedaron en `pending` o en `processing` por un reinicio se retoman una sola vez;
   - un mensaje en `processing` por más de 10 minutos pasa a `uncertain` sin reenviarse, para no duplicar respuestas.
   - Hacerlo desde el arranque (`server.ts`) o desde el barrido horario (`services/maintenance.ts`).
2. **Consumo:**
   - cada respuesta generada con IA queda en `agent_runs` (agente `atencion`, `trigger` = `token` o el que corresponda; **sin guardar el texto del cliente**, solo un resumen corto, como ya hace `executeAgent`);
   - gasta el cupo con `reserveRun` y devuelve la ejecución con `releaseRun` si falla (`services/agentQuota.ts`);
   - sin cupo, el mensaje queda en `review` y no responde.
3. **Respuestas fijas:**
   - reglas por empresa (palabra o frase clave → respuesta fija) que se aplican **antes** de la IA y no gastan cupo;
   - guardarlas en un modelo nuevo con migración al final de `migrations/index.ts`;
   - CRUD para owner y admin en `/api/waha/rules`, validado y con bitácora (`auditedWrite`).
   - Pantalla en `/panel`, dentro de la pestaña de redes sociales o de agentes (la que hoy muestra WhatsApp).
4. **Pruebas:**
   - reproceso sin duplicar;
   - `uncertain` por tiempo;
   - consumo registrado y cupo agotado;
   - regla fija sin IA;
   - otra empresa no ve ni toca las reglas ajenas.

Reglas de `AGENTS.md`. No toque la compra de agentes salvo para **usar** `reserveRun` y `releaseRun`. Al terminar, tache C8 en `docs/tareas/README.md` y la línea de WAHA en `docs/Estado_del_proyecto_2026-12-01.md`.

## Cierre

hecho por Codex, rama feat/codex-waha. Sin push ni PR por instrucción de la sesión.

- Recuperación al arrancar antes de escuchar HTTP; los `processing` de más de diez minutos quedan `uncertain`.
- Registro de tokens y duración en `agent_runs`, con resumen genérico y sin texto del cliente ni salida de IA. Sin cupo queda `review`; un fallo de IA devuelve la reserva.
- Reglas por empresa, aplicadas por orden de creación, sin distinguir tildes ni mayúsculas. CRUD auditado para owner/admin y pantalla en Panel > Redes sociales > WhatsApp: respuestas fijas. Funcionan sin proveedor de IA y sin consumir cupo.
- Archivos de integración adicionales: `models/index.ts` para registrar el modelo, `routes/index.ts` y nuevas rutas/controlador para montar el CRUD, `server.ts` para recuperar al arrancar; `test/User.test.ts` para reconocer la tabla nueva y `test/crm.test.ts` para aislamiento, roles y auditoría. El frontend reutiliza formularios, hooks y servicios del CRM mediante `config/crm/waha.ts`, `CrmPanel.tsx` y `content/es.ts`.
- Verificaciones: agentes 69/69; backend typecheck, 168 pruebas aprobadas (6 MySQL omitidas por falta de configuración) y build; frontend lint, 253/253 y build. Pruebas/build de frontend ejecutados fuera del aislamiento por permisos de esbuild. Solo avisos de configuración pública faltante del sitio.
