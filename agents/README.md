# bva-agents

Agentes de IA autónomos de BVA Business Solutions. Paquete TypeScript que usa `bva-backend` (dependencia `file:../agents`).

Este paquete **no toca la base de datos ni recibe credenciales del navegador**: el backend le entrega un *puerto de datos* ya filtrado por la empresa y la llave de la IA vive solo en el servidor.

## Cómo trabaja un agente

1. El backend valida quién pide (JWT de un usuario o token de agente), el permiso, la licencia y la entrada.
2. `runAgent` arma las instrucciones y llama a la IA con las herramientas del agente.
3. La IA decide qué herramientas usar (buscar clientes, ver ventas, registrar un prospecto…); el motor las ejecuta con los datos de esa empresa y le devuelve el resultado.
4. Se repite hasta que la IA llama a `entregar_resultado` con una salida que cumple el esquema (si no lo cumple, se le devuelve para que corrija), o hasta agotar los pasos.
5. El agente revisa la salida: queda en `ok`, en `revisar` (necesita aprobación humana) o en `error`. El backend lo guarda en la bitácora `agent_runs`.

Defensas: la entrada y los resultados de herramientas se tratan como datos, no instrucciones; las herramientas validan sus argumentos; la empresa sale de la credencial, nunca de la entrada.

## Los nueve agentes

| Código | Ruta | Quién lo ejecuta con sesión | Herramientas | Queda en "revisar" si… |
| --- | --- | --- | --- | --- |
| `facturas` | `POST /api/agents/invoices/run` | owner, admin, agent | — | no es factura, falta número o los montos no cuadran |
| `rag` | `POST /api/agents/rag/ask` | owner, admin, agent | buscar_catalogo | no encontró la información |
| `multimedia` | `POST /api/agents/media/run` | owner, admin, agent | buscar_catalogo | siempre (aprobación antes de publicar) |
| `contable` | `POST /api/agents/accounting/run` | owner, admin, agent | resumen_ventas | hay alertas contables |
| `rrhh` | `POST /api/agents/hr/run` | owner, admin, agent | listar_personal | requiere abogado |
| `atencion` | `POST /api/agents/support/run` | owner, admin, agent | buscar_clientes, citas_de_cliente, buscar_catalogo, registrar_prospecto | lo escala a una persona |
| `analista` | `POST /api/agents/analytics/run` | owner, admin | resumen_ventas, embudo_prospectos, resumen_citas | — |
| `cumplimiento` | `POST /api/agents/compliance/run` | owner, admin, viewer | resumen_bitacora | requiere revisión legal o hay riesgos altos |
| `redes` | `POST /api/agents/social/run` | owner, admin, agent | buscar_catalogo | siempre (aprobación antes de publicar) |

Cada agente trae `inputExample` con una entrada válida (también sale en `GET /api/agents`).

## Autorización por tokens

- **Con sesión (plataforma):** el usuario inicia sesión y la plataforma llama a las rutas con su JWT. Se aplica la matriz de permisos por rol.
- **Autónomo (n8n, tareas programadas):** un owner o admin crea un token desde la plataforma con `POST /api/agent-tokens { name, agents, expiresInDays }`. Se muestra una sola vez (`bva_agt_...`), se guarda solo su hash, tiene alcance (qué agentes) y vencimiento, y se revoca con `DELETE /api/agent-tokens/:id`. Ese token **solo** sirve para `/api/agents`.

En ambos casos la empresa necesita licencia vigente del agente (`agent_licenses`). Mientras no exista el panel de superadmin, se activa con:

```bash
cd bva-backend
npm run agents:license -- clinica-vida todos      # o un código: facturas
```

## Proveedor de IA

Por defecto DeepSeek (`deepseek-chat`), con el formato `/chat/completions`. Cualquier proveedor compatible sirve cambiando las variables del backend:

```
AGENTS_LLM_API_KEY=...
AGENTS_LLM_BASE_URL=https://api.deepseek.com
AGENTS_LLM_MODEL=deepseek-chat
```

Límites a tener en cuenta con DeepSeek: no lee ni genera imágenes (el lector de facturas trabaja con texto o XML y el agente multimedia entrega `promptImagen` para otro generador), y procesa los datos fuera de Costa Rica (revisar la política de privacidad y los consentimientos).

## Comandos

```bash
npm install
npm run typecheck
npm test        # IA simulada: no gasta saldo
npm run build   # genera dist/, que es lo que importa el backend
```

## Agregar un agente

1. Crear `src/catalog/<codigo>.ts` con `code`, `slug`, `roles`, `parseInput`, `summarize`, `instructions`, `tools`, `output` y `review`.
2. Agregarlo a `AGENTS` en `src/catalog/index.ts`.
3. Si necesita datos nuevos, agregar el método a `AgentDataPort` (`src/core/types.ts`) e implementarlo en `bva-backend/src/services/agentDataPort.ts`, siempre filtrando por `tenantId`.
4. Probar con `npm test`. Al arrancar, el backend lo agrega solo a la tabla `agents`.
