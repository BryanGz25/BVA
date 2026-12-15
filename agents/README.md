# bva-agents

Agentes de IA autónomos de BVA Business Solutions. Paquete TypeScript que usa `bva-backend` (dependencia `file:../agents`).

Este paquete **no toca la base de datos ni recibe credenciales del navegador**: el backend le entrega un *puerto de datos* ya filtrado por la empresa y la llave de la IA vive solo en el servidor.

## Cómo trabaja un agente

1. El backend valida quién pide (JWT de un usuario o token de agente), el permiso, la licencia y la entrada.
2. `runAgent` arma las instrucciones y llama a la IA con las herramientas del agente.
3. La IA decide qué herramientas usar (buscar clientes, ver ventas, registrar un prospecto…); el motor las ejecuta con los datos de esa empresa y le devuelve el resultado.
4. Se repite hasta que la IA llama a `entregar_resultado`. Antes de aceptar, el motor revisa en código:
   - **Formato:** la salida cumple el esquema.
   - **Herramientas obligatorias (`requiredTools`):** la IA no puede entregar sin haber consultado los datos.
   - **`verify` del agente:** compara contra lo que devolvieron las herramientas (ids que existen, cada cita o despacho una sola vez, capacidad de los camiones, orden según las ventanas horarias, ningún despacho sin asignar si cabe en un camión libre, tono según el atraso…). Si algo falla, se le devuelve a la IA para que corrija (hasta 2 veces). Si sigue mal, se entrega marcado en `revisar`, sin perder el trabajo.
   - **`finalize` del agente:** recalcula en código las cifras que no deben depender de la IA (montos contables, métricas del analista, días de inventario, carga por ruta, total vencido) y toma nombres y teléfonos de la base de datos.
5. El agente revisa la salida: queda en `ok`, en `revisar` (necesita aprobación humana) o en `error`. El backend lo guarda en la bitácora `agent_runs`, con los tokens gastados.

Defensas: la entrada y los resultados de herramientas se tratan como datos, no instrucciones; las herramientas validan sus argumentos; la empresa sale de la credencial, nunca de la entrada. Contra la inyección de segundo orden, la entrada y lo que devuelve cada herramienta llegan a la IA entre `<datos>…</datos>` (con los `<` internos escapados para que un dato no cierre la etiqueta) y el nombre de la empresa se sanea (`sanitizeInline`: sin saltos de línea, caracteres de control ni comillas, máximo 80 caracteres) antes de entrar al prompt de sistema. Son defensas en profundidad: lo que de verdad no puede pasar se impide en código.

`summarize` nunca copia texto libre en la bitácora `agent_runs` (puede traer datos personales): guarda tipo, tema y largo; del remitente de una factura, solo el dominio.

Límites para que ninguna ejecución se quede pegada ni se dispare el costo (`RunOptions`):

| Opción | Por defecto | Al superarlo |
| --- | --- | --- |
| `maxSteps` | 8 (o el del agente) | `error` |
| `maxToolCalls` | 24 | se le pide a la IA que entregue con lo que tiene |
| `deadlineMs` | 150 000 | `error`. Es el total de la ejecución: `llm.chat()` y `tool.execute()` reciben un `AbortSignal` y, si no lo respetan, el motor deja de esperarlos |
| `maxTotalTokens` | 300 000 (entrada + salida, acumulado) | `error`, con el consumo registrado |

Además hay reintentos ante saturación o falla temporal del proveedor (429, 500, 502, 503, 504): respetan `Retry-After` (tope 20 s) y, si no viene, esperan 2 s, 6 s y 15 s con ±20 % al azar; si la espera no cabe en el tiempo que queda, se entrega de una vez el error real. Los errores guardan el código HTTP y el motivo que da el proveedor en su respuesta (nunca la petición). Cada corrección (formato, herramientas obligatorias o verificación) gasta uno de los 2 intentos; agotados, un formato inválido o una entrega sin consultar terminan en error y una verificación pendiente queda en «revisar». En el penúltimo paso se le avisa a la IA que entregue. Una respuesta cortada por el límite de salida (`finish_reason: 'length'`) termina con un error de respuesta truncada. Una consulta repetida con los mismos datos se responde de memoria.

Una herramienta que ya había empezado a escribir (por ejemplo `registrar_prospecto`) puede terminar después del corte si el puerto de datos no atiende la señal.

## Costos y precios

`npm run costs` calcula, para cada agente, los tokens y el costo en colones por ejecución (típico y máximo), con el tamaño real de sus instrucciones y el tipo de cambio del día. La propuesta comercial completa (funciones por sector y paquetes) está en [`docs/agentes/Cartera_y_precios_agentes_BVA.md`](../docs/agentes/Cartera_y_precios_agentes_BVA.md).

## La cartera: 16 agentes

Los 9 primeros son los del anteproyecto. Los siguientes 6 amplían la oferta por módulo para futuros clientes (cada uno se vende con su licencia), y el último es interno de BVA.

| Código | Ruta | Quién lo ejecuta con sesión | Herramientas | Queda en "revisar" si… |
| --- | --- | --- | --- | --- |
| `facturas` | `POST /api/agents/invoices/run` | owner, admin, agent | tipo_cambio | no es factura, falta número o los montos no cuadran |
| `rag` | `POST /api/agents/rag/ask` | owner, admin, agent | buscar_catalogo (solo catálogo, no documentos) | no encontró la información |
| `multimedia` | `POST /api/agents/media/run` | owner, admin, agent | buscar_catalogo | siempre (aprobación antes de publicar) |
| `contable` | `POST /api/agents/accounting/run` | owner, admin, agent | resumen_ventas, tipo_cambio | hay alertas contables |
| `rrhh` | `POST /api/agents/hr/run` | owner, admin, agent | listar_personal | siempre (revisión humana; indica si requiere abogado) |
| `atencion` | `POST /api/agents/support/run` | owner, admin, agent | buscar_catalogo, registrar_prospecto; con contacto verificado, además buscar_clientes y citas_de_cliente | lo escala a una persona |
| `analista` | `POST /api/agents/analytics/run` | owner, admin | resumen_ventas, embudo_prospectos, resumen_citas | — |
| `cumplimiento` | `POST /api/agents/compliance/run` | owner, admin, viewer | resumen_bitacora | requiere revisión legal o hay riesgos altos |
| `redes` | `POST /api/agents/social/run` | owner, admin, agent | buscar_catalogo | siempre (aprobación antes de publicar) |
| `citas` | `POST /api/agents/appointments/run` | owner, admin, agent | citas_del_dia | hay citas sin teléfono |
| `ventas` | `POST /api/agents/sales/run` | owner, admin, agent | prospectos_estancados, buscar_catalogo | — |
| `inventario` | `POST /api/agents/inventory/run` | owner, admin, agent | movimiento_inventario | algo se agota en 3 días o menos |
| `reservas` | `POST /api/agents/bookings/run` | owner, admin, agent | ocupacion, clima | — |
| `logistica` | `POST /api/agents/logistics/run` | owner, admin, agent | despachos_del_dia, flota, clima | quedan despachos sin asignar o hay alertas |
| `cobros` | `POST /api/agents/collections/run` | owner, admin, agent | cuentas_por_cobrar, tipo_cambio | hay recordatorios en tono firme |
| `seguimiento` | `POST /api/agents/clients/run` | owner, admin **de la empresa de BVA** | estado_clientes | — |

Cada agente trae `inputExample` con una entrada válida (también sale en `GET /api/agents`).

### Atención: contacto verificado

Un nombre, teléfono o correo escrito en el mensaje no prueba quién escribe. `atencion` solo consulta datos de clientes si la entrada trae `contactoVerificado`:

```json
{ "mensaje": "¿Qué citas tengo?", "canal": "whatsapp", "contactoVerificado": { "telefono": "+50688881234" } }
```

- Es un campo interno que debe derivarse de una identidad comprobada por el servidor. La ruta pública del agente valida la sesión o el token de agente y rechaza este campo con HTTP 400.
- `contacto` (lo que la persona dice de sí misma) sirve solo para registrar un prospecto.
- Sin contacto verificado, las herramientas de clientes no existen en esa ejecución.
- Con él, `buscar_clientes` no recibe parámetros y devuelve solo las fichas cuyo teléfono o correo coincide exactamente; `citas_de_cliente` rechaza cualquier otro id. Se aplica en código (`toolsFor` del agente y `verifiedCustomerTools`).

### Alcance de `rag`

Busca únicamente en el catálogo de productos y servicios. No consulta documentos, políticas ni manuales porque `AgentDataPort` todavía no los expone; cuando lo haga, se agrega la herramienta `buscar_documentos`.

### Checklist por tipo de cliente

| Si el cliente es… | Módulo | Agentes que le sirven |
| --- | --- | --- |
| Consultorio, clínica, salón, taller | Pacientes y citas | `citas`, `atencion`, `rag`, `redes` |
| Tienda o distribuidora | Comercio | `inventario`, `cobros`, `contable`, `facturas` |
| Distribuidora con reparto | Logística | `logistica`, `cobros`, `inventario` |
| Hotel, cabinas, tours | Turismo | `reservas`, `atencion`, `redes`, `multimedia` |
| Empresa de servicios B2B | CRM | `ventas`, `cobros`, `analista`, `atencion` |
| Cualquier pyme | Base | `facturas`, `contable`, `rrhh`, `cumplimiento`, `analista` |

Los agentes de rutina (`citas`, `ventas`, `inventario`, `logistica`, `cobros`, `seguimiento`) funcionan con el cuerpo vacío `{}`: toman fechas y límites por defecto (por ejemplo, "mañana" en la hora de la empresa). Son los ideales para programar con un token de agente en n8n.

### Agente interno de BVA

`seguimiento` solo existe para la empresa cuyo slug es `BVA_PLATFORM_TENANT_SLUG` (por defecto `bva`). Para cualquier otra empresa no aparece en el catálogo, responde 404 y no se puede poner en un token. Solo ve cifras agregadas de cada cliente (suscripción, usuarios, licencias, uso y errores), nunca sus datos operativos.

### Fuentes externas

| Herramienta | Fuente | Qué se envía |
| --- | --- | --- |
| `tipo_cambio` | API pública de Hacienda (tipo de referencia del BCCR) | nada |
| `clima` | Open-Meteo (geocodificación limitada a Costa Rica y pronóstico) | solo el nombre del lugar |

No necesitan llave. El backend guarda la respuesta en caché (tipo de cambio 1 h, clima 30 min).

## Autorización por tokens

- **Con sesión (plataforma):** el usuario inicia sesión y la plataforma llama a las rutas con su JWT. Se aplica la matriz de permisos por rol.
- **Autónomo (n8n, tareas programadas):** un owner o admin crea un token desde la plataforma con `POST /api/agent-tokens { name, agents, expiresInDays }`. Se muestra una sola vez (`bva_agt_...`), se guarda solo su hash, tiene alcance (qué agentes) y vencimiento, y se revoca con `DELETE /api/agent-tokens/:id`. Ese token **solo** sirve para `/api/agents`.

En ambos casos la empresa necesita licencia vigente del agente (`agent_licenses`). Mientras no exista el panel de superadmin, se activa con:

```bash
cd bva-backend
npm run agents:license -- clinica-vida todos      # o un código: facturas
```

## Proveedor de IA

Por defecto DeepSeek (`deepseek-flash`, V4.1 Flash) sin modo pensamiento, con el formato `/chat/completions`. El modo pensamiento viene activado por defecto en la API de DeepSeek; se apaga porque encarece la ejecución y, con herramientas, obliga a reenviar el razonamiento en cada paso (si se activa con `AGENTS_LLM_THINKING=enabled`, el motor también lo reenvía). Cualquier proveedor compatible sirve cambiando las variables del backend. Desde el 08/12/2026 BVA usa **Gemini**, con su modo compatible:

```
AGENTS_LLM_API_KEY=...
AGENTS_LLM_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai
AGENTS_LLM_MODEL_LIGHT=gemini-3.5-flash-lite
AGENTS_LLM_MODEL=gemini-3.6-flash
AGENTS_LLM_MODEL_ADVANCED=gemini-3.6-flash   # un modelo Pro cuando la cuenta tenga créditos
AGENTS_LLM_THINKING=omit                     # Gemini no conoce el parámetro de DeepSeek
```

### Modelo por agente

Cada agente tiene un nivel en [`src/catalog/tiers.ts`](src/catalog/tiers.ts), y el backend usa el modelo de ese nivel:

| Nivel | Agentes | Por qué |
| --- | --- | --- |
| `light` | citas, redes, multimedia, seguimiento | Redactan mensajes y borradores con datos ya calculados |
| `standard` | atención, rag, ventas, cobros, inventario, logística, reservas (y el bot de WhatsApp) | Hablan con clientes o deciden con varias reglas |
| `advanced` | analista, contable, facturas, cumplimiento, rrhh | Cifras, impuestos, montos exactos y temas legales |

Un agente nuevo debe agregarse a `tiers.ts`; una prueba lo exige.

**Costo.** El costo de IA de `/admin` suma por agente y aplica la tarifa del modelo de su nivel (`PROVIDER_PRICES` en `src/pricing.ts`). Un modelo sin tarifa en la tabla se calcula con la más cara, para no subestimar; al cambiar de modelo, agregue su tarifa. `npm run costs` estima el costo y el margen de cada agente con los modelos por nivel.

**Plan gratuito de Google:** no sirve para producción. En las pruebas del 08/12 los agentes recibieron "saturado" (429) y se pasaron del tiempo con todos los modelos; además Google usa esos datos para mejorar sus productos. Hay que agregar créditos antes de vender agentes.

**Margen con Gemini (cuota llena, `gemini-3.6-flash`):** atención usa el 75 % del precio de la licencia y rag el 63 %, contra la meta de 15 %. Con `gemini-3.5-flash-lite` bajan a 19,5 % y 17,2 %. Falta decidir entre bajarlos de nivel, subir el precio o reducir las ejecuciones incluidas. Para decidir con cifras medidas y no estimadas, corra `npm run bench -- atencion rag --runs 20` con la llave de Gemini (una vez con el modelo de su nivel y otra con `--model gemini-3.5-flash-lite`) y compare la tasa de fallos y el % del precio.

Límites a tener en cuenta con DeepSeek: no lee ni genera imágenes (el lector de facturas trabaja con texto o XML y el agente multimedia entrega `promptImagen` para otro generador; si la entrada trae una imagen, ambos la rechazan con un error claro en vez de inventar su contenido), y procesa los datos fuera de Costa Rica (revisar la política de privacidad y los consentimientos).

## Comandos

El canal de WhatsApp tiene una [integración WAHA para el backend de BVA](../docs/whatsapp-waha.md). Para preparar la entrega, siga el [guion de demostración con datos sintéticos](../docs/agentes/Guion_de_demo_FWD.md).

```bash
npm install
npm run typecheck
npm test        # IA simulada: no gasta saldo
npm run build   # genera dist/, que es lo que importa el backend
npm run bench -- atencion rag --runs 10   # medición REAL (gasta saldo): latencia, fallos, costo y margen
```

## Agregar un agente

1. Crear `src/catalog/<codigo>.ts` con `code`, `slug`, `roles`, `parseInput`, `summarize` (sin texto libre ni datos personales), `instructions`, `tools`, `output` y `review` (`code` solo letras minúsculas). Si las herramientas dependen de la entrada, usar `toolsFor` (solo puede reducir o reemplazar las de `tools`).
2. Agregarlo a `AGENTS` en `src/catalog/index.ts` y su fila en `docs/anteproyecto/matriz_permisos.json`.
3. Si necesita datos nuevos, agregar el método a `AgentDataPort` (`src/core/types.ts`) e implementarlo en `bva-backend/src/services/agentDataPort.ts`, siempre filtrando por `tenantId`.
4. Probar con `npm test`. Al arrancar, el backend lo agrega solo a la tabla `agents`.

## Contacto verificado en WhatsApp

El webhook de WhatsApp del backend deriva el contacto del número firmado por WAHA en chats individuales que lo incluyen. Su automatización limita las herramientas al catálogo público de la empresa. [Guía de WAHA](../docs/whatsapp-waha.md)
