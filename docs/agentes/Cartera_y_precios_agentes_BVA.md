# Cartera de agentes de IA de BVA: funciones y precios

Versión 1.0 · 24 de noviembre de 2026 · Grupo BVA

Este documento sirve como lista de verificación para ofrecer agentes a futuros clientes. Para cada agente indica qué hace, en qué sectores sirve, cuántos tokens de IA gasta, cuánto le cuesta a BVA y un precio de licencia propuesto.

Los precios de licencia son una **propuesta comercial** que BVA debe confirmar. Los costos de IA, en cambio, se calculan con las tarifas oficiales y con el tamaño real de cada agente.

## 1. Cómo se calculó

| Dato | Valor | Fuente |
| --- | --- | --- |
| Modelo de IA | `deepseek-flash` (DeepSeek V4.1 Flash), sin modo pensamiento | [Tarifas oficiales de DeepSeek](https://api-docs.deepseek.com/quick_start/pricing) |
| Tarifa usada | Hora pico (la más cara): entrada USD 0,30 por millón de tokens, entrada en caché USD 0,006, salida USD 1,20 | Ídem. Fuera de la hora pico cuesta la mitad |
| Tipo de cambio | ₡445,20 por dólar (venta del 24/11/2026) | BCCR, vía la API pública de Hacienda |
| Tamaño de cada agente | Instrucciones + herramientas + formato de salida, **medidos en el código** | `agents/src/pricing.ts` |
| Uso típico | Perfil de una pyme costarricense por agente (datos que lee, llamadas, largo de la respuesta) | `USAGE_PROFILES` en el mismo archivo |
| Caso máximo | Dos correcciones de la IA y el doble de datos | Ídem |

Un **token** equivale a unas ¾ partes de una palabra. Las cifras se recalculan con `npm run costs` dentro de `agents/`. El costo real de cada ejecución queda guardado en la bitácora (`agent_runs`), así que conviene revisarlo al mes de uso y ajustar.

## 2. Costo y precio por agente

| Agente | Tokens por ejecución (típico / máximo) | Costo IA por ejecución (típico / máximo) | Uso típico al mes | Costo IA al mes | Licencia propuesta (mes) | Ejecuciones incluidas | Costo IA con la cuota llena | % del precio |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Lector de facturas por correo (`facturas`) | 4 476 / 9 372 | ₡0,57 / ₡0,94 | 300 | ₡172 | ₡19 900 | 500 | ₡470 | 2,4 % |
| Asistente conversacional (`rag`) | 2 524 / 6 548 | ₡0,36 / ₡0,66 | 1 500 | ₡539 | ₡14 900 | 2 000 | ₡1 323 | 8,9 % |
| Generador de contenido multimedia (`multimedia`) | 2 836 / 7 172 | ₡0,50 / ₡0,93 | 40 | ₡20 | ₡14 900 | 100 | ₡93 | 0,6 % |
| Agente contable (`contable`) | 2 520 / 5 740 | ₡0,40 / ₡0,73 | 10 | ₡4 | ₡17 900 | 60 | ₡44 | 0,2 % |
| Agente de recursos humanos (`rrhh`) | 2 480 / 5 860 | ₡0,50 / ₡0,95 | 30 | ₡15 | ₡12 900 | 100 | ₡95 | 0,7 % |
| Agente de atención al cliente (`atencion`) | 6 073 / 12 795 | ₡0,53 / ₡0,88 | 1 500 | ₡793 | ₡24 900 | 3 000 | ₡2 630 | 10,6 % |
| Analista de datos (`analista`) | 5 514 / 11 980 | ₡0,67 / ₡1,21 | 20 | ₡13 | ₡19 900 | 100 | ₡121 | 0,6 % |
| Asistente de cumplimiento (`cumplimiento`) | 2 664 / 5 868 | ₡0,50 / ₡0,92 | 10 | ₡5 | ₡12 900 | 50 | ₡46 | 0,4 % |
| Agente de redes sociales (`redes`) | 3 260 / 8 020 | ₡0,71 / ₡1,36 | 12 | ₡9 | ₡14 900 | 60 | ₡82 | 0,5 % |
| Confirmación de citas (`citas`) | 6 078 / 17 456 | ₡1,45 / ₡2,84 | 30 | ₡43 | ₡14 900 | 90 | ₡256 | 1,7 % |
| Seguimiento de prospectos (`ventas`) | 5 094 / 13 488 | ₡1,18 / ₡2,27 | 30 | ₡35 | ₡14 900 | 90 | ₡204 | 1,4 % |
| Alertas de inventario (`inventario`) | 6 576 / 21 452 | ₡1,02 / ₡1,98 | 30 | ₡31 | ₡14 900 | 90 | ₡178 | 1,2 % |
| Ocupación y reservas (`reservas`) | 3 794 / 9 688 | ₡0,68 / ₡1,26 | 8 | ₡5 | ₡14 900 | 60 | ₡76 | 0,5 % |
| Planificador de despachos (`logistica`) | 10 260 / 26 590 | ₡1,36 / ₡2,58 | 26 | ₡35 | ₡24 900 | 90 | ₡232 | 0,9 % |
| Gestión de cobros (`cobros`) | 8 243 / 19 745 | ₡1,55 / ₡2,99 | 8 | ₡12 | ₡14 900 | 60 | ₡179 | 1,2 % |
| Seguimiento de clientes BVA (`seguimiento`) | 7 294 / 22 888 | ₡1,49 / ₡2,93 | 30 | ₡45 | Interno, no se vende | — | — | — |

**Lectura rápida:**
- **Costo por ejecución:** ninguna ejecución cuesta más de ₡3 en IA, ni siquiera en el peor caso.
- **Peso de la IA en el precio:** aun si el cliente agota todas sus ejecuciones incluidas, la IA representa como máximo el 10,6 % del precio, en el caso de `atencion`. En la mayoría de los agentes queda por debajo del 2 %.
- **Qué paga la licencia:** el precio cubre sobre todo el valor para el cliente, el soporte, la infraestructura y el desarrollo, no la IA.

**Ejecuciones extra:** se propone cobrar ₡2 900 por cada 100 ejecuciones adicionales en cualquier agente. Incluso en el agente más caro, 100 ejecuciones extra le cuestan a BVA unos ₡300 en IA.

## 3. Qué hace cada agente en cada sector

| Sector | Agente | Qué resuelve en concreto |
| --- | --- | --- |
| **Salud** (consultorios, clínicas, dentistas, veterinarias) | `citas` | Cada tarde prepara el WhatsApp de confirmación de las citas de mañana y avisa cuáles no tienen teléfono. Reduce las ausencias. |
| | `atencion` | Responde consultas de precios y horarios con el catálogo real y escala los temas de salud a una persona. |
| | `rag` | Responde preguntas frecuentes de pacientes (servicios, duración, precios). |
| | `cumplimiento` | Orienta sobre la Ley 8968 para manejar datos de pacientes (siempre marca revisión legal). |
| **Comercio** (tiendas, ferreterías, distribuidoras) | `inventario` | Calcula cuántos días le quedan a cada producto, cuánto reponer y qué está quieto en bodega. |
| | `cobros` | Prepara los recordatorios de pago por WhatsApp o correo, en tono amable o firme según el atraso. Suma lo vencido en colones. |
| | `facturas` | Lee las facturas electrónicas de proveedores que llegan por correo y revisa que los montos cuadren. |
| | `contable` | Cierre del mes: ingresos, IVA, pedidos y alertas para el contador. |
| **Distribución y logística** | `logistica` | Arma las rutas del día por zona, respetando la capacidad de cada camión, las licencias vigentes de los conductores y la lluvia. |
| | `cobros`, `inventario` | Cobro a clientes de crédito y reposición de bodega. |
| **Turismo** (hoteles, cabinas, tours) | `reservas` | Mide la ocupación por propiedad, encuentra las semanas flojas y propone promociones según el clima. |
| | `atencion` | Responde a huéspedes por WhatsApp e Instagram y registra a los interesados como prospectos. |
| | `redes`, `multimedia` | Publicaciones y videos cortos de temporada, listos para aprobar. |
| **Servicios profesionales B2B** (agencias, consultoras, talleres) | `ventas` | Encuentra los prospectos que se están enfriando, los prioriza por valor y redacta el seguimiento. |
| | `cobros` | Recordatorios de facturas por cobrar. |
| | `analista` | Compara meses (ventas, prospectos, citas) y da recomendaciones con cifras. |
| **Cualquier pyme** (administración) | `facturas`, `contable` | Facturas de proveedores y cierre del mes. |
| | `rrhh` | Aguinaldo, vacaciones y jornadas según el Código de Trabajo. Ante despidos, incapacidades o embarazo siempre recomienda abogado. |
| | `cumplimiento` | Protección de datos y uso responsable de los agentes. |
| | `analista` | Preguntas de negocio con cifras de la propia empresa. |
| **BVA (interno)** | `seguimiento` | Salud de cada cliente: renovación, uso, errores y riesgo de abandono, con la acción a tomar. |

## 4. Paquetes por sector (propuesta)

| Paquete | Agentes incluidos | Suma por separado | Precio del paquete | Ahorro para el cliente | Costo IA mensual típico para BVA |
| --- | --- | --- | --- | --- | --- |
| Salud y citas | `citas`, `atencion`, `rag`, `redes` | ₡69 600 | **₡52 900** | 24 % | ≈ ₡1 384 |
| Comercio | `inventario`, `cobros`, `contable`, `facturas` | ₡67 600 | **₡49 900** | 26 % | ≈ ₡219 |
| Distribución y logística | `logistica`, `cobros`, `inventario`, `facturas` | ₡74 600 | **₡54 900** | 26 % | ≈ ₡250 |
| Turismo | `reservas`, `atencion`, `redes`, `multimedia` | ₡69 600 | **₡52 900** | 24 % | ≈ ₡827 |
| Servicios B2B | `ventas`, `cobros`, `analista`, `atencion` | ₡74 600 | **₡54 900** | 26 % | ≈ ₡854 |
| Administración pyme | `facturas`, `contable`, `rrhh`, `cumplimiento`, `analista` | ₡83 500 | **₡59 900** | 28 % | ≈ ₡210 |
| Todo incluido | Los 15 agentes que se venden | ₡252 500 | **₡149 900** | 41 % | ≈ ₡1 733 |

En todos los paquetes la IA representa menos del 3 % del precio con un uso típico.

## 5. Cómo se cobra y qué controla el sistema

- **Licencia por agente y empresa:** cada agente necesita una licencia vigente (`agent_licenses`). Mientras no exista el panel de superadmin, se activa con `npm run agents:license -- <empresa> <agente|todos>`.
- **Precio en la base de datos:** el precio final que BVA confirme se guarda en `agents.monthly_license`. Ese valor no se sobrescribe al reiniciar el servidor.
- **Límite de uso:** cada empresa puede hacer como máximo 20 ejecuciones por minuto, lo que protege el saldo de IA ante abusos.
- **Medición:** cada ejecución guarda en la bitácora los tokens de entrada, de caché y de salida. Con eso se puede facturar el excedente y recalibrar estos números.

## 6. Riesgos y supuestos

- **Las tarifas cambian:** DeepSeek se reserva el derecho de ajustarlas. Si se duplicaran, la IA seguiría por debajo del 22 % del precio en el peor agente.
- **Tipo de cambio:** se usó ₡445,20. Una variación del 10 % mueve el costo de IA en la misma proporción.
- **Perfiles de uso:** los perfiles son estimados. Un cliente con 3 000 productos o 200 citas diarias consume más; para esos casos conviene un plan de ejecuciones extra.
- **Caso pesimista:** el cálculo usa la tarifa de hora pico y no cuenta la caché entre ejecuciones distintas, así que el costo real debería salir igual o menor.
- **Datos fuera del país:** DeepSeek procesa los datos fuera de Costa Rica. Esto debe quedar en la política de privacidad y en los consentimientos (ver el agente `cumplimiento`).
