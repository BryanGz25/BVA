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
