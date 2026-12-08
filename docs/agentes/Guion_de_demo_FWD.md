# Guion de entrega de agentes de IA

Use una instalación de ensayo con MySQL, un proveedor de IA configurado mediante `AGENTS_LLM_API_KEY` y datos sintéticos. El recorrido comprueba permisos, calidad de la salida, revisión humana y consumo.

## Preparación

1. En `bva-backend`, configure `SEED_PASSWORD` en el entorno y ejecute `npm run seed`. El seed crea cuentas `owner`, `admin`, `agent` y `viewer` para las empresas de prueba.
2. Use `cafe-la-esquina` para mostrar el catálogo y el pedido de ejemplo. Active el módulo de agentes desde la administración de ensayo y confirme que Atención, Facturas y Analista tengan licencias vigentes. Puede otorgar cada licencia con `npm run agents:license -- cafe-la-esquina <código>`.
3. En `/ingresar`, use `owner@cafe-la-esquina.demo.bva.cr` y el identificador `cafe-la-esquina`. Abra **Agentes de IA** en `/panel`. Para mostrar una compra controlada, use `PAYMENTS_PROVIDER=simulated` en desarrollo o pruebas. [Guía de pagos](../pagos.md)

## Casos para ejecutar

Abra cada agente, sustituya el ejemplo del editor JSON por la entrada indicada y pulse el botón de ejecución.

### Atención

```json
{"mensaje":"¿Cuánto cuesta el café en grano de 250 g?","canal":"web"}
```

El catálogo de la carga inicial indica ₡3.500. Compare la respuesta con el producto vigente de la empresa. Para probar revisión, cambie el mensaje a «Me cobraron dos veces el mismo pedido». La queja debe aparecer en la bitácora con estado de revisión y motivo de escalamiento.

### Facturas

```json
{"remitente":"facturas@proveedor.example","correo":"Factura de Proveedor Demo S.A., número 00100001010000000123, fecha 2026-12-01, moneda CRC. Línea: 1 servicio de mantenimiento por 10000. Subtotal 10000, IVA 1300, total 11300."}
```

La salida debe identificar el proveedor, el consecutivo y los importes 10000, 1300 y 11300. Repita con el total declarado de 11200. Debe conservar ese importe y quedar en revisión porque el subtotal más el impuesto da 11300. Abra la salida desde la bitácora y muestre la acción de aprobación con un dueño o administrador.

### Analista

```json
{"pregunta":"¿Cuánto se cobró y cuántos pedidos hubo en el periodo?","desde":"2026-12-07","hasta":"2026-12-07"}
```

Sustituya las dos fechas por el día de carga del pedido `DEMO-0001`. En una instalación recién sembrada y sin pedidos adicionales, espere ₡7.910 cobrados, ₡910 de impuestos y un pedido. Compare las métricas con los pedidos del mismo periodo. Repita en un intervalo sin actividad y compruebe que las métricas y el resumen reflejan la ausencia de datos.

## Evidencias de la entrega

- Registre la URL de ensayo, la revisión de Git y el modelo utilizado.
- Capture la salida y el estado de cada ejecución con datos sintéticos. Para cada caso anote el identificador, `durationMs`, `usage.promptTokens`, `usage.completionTokens` y el motivo de revisión si aplica. Estos campos se pueden consultar en la respuesta de ejecución o en `GET /api/agent-runs` con una sesión autorizada.
- Ingrese como auditor de la empresa para comprobar que la bitácora muestra metadatos sin la salida. En una segunda empresa, verifique que aparecen únicamente sus propias ejecuciones. [Roles y permisos](../roles_y_permisos.md)
- Para demostrar facturas por correo, ejecute por separado el recorrido de la bandeja global de BVA. El flujo de n8n registra adjuntos en **Facturas recibidas** de `/admin`; el agente Facturas del panel procesa texto o XML de la empresa. El alcance de [C3](../tareas/codex-3-n8n-facturas.md) pide la extracción y recepción en la API. [Guía de n8n](../automatizaciones.md#facturas-por-correo-c3)

## Alcance de la demo e integraciones

RAG consulta productos y servicios del catálogo. Multimedia genera borradores y un prompt para producir imágenes en otro servicio. La automatización por correo extrae datos de XML y texto de PDF. Para facturas escaneadas se requiere OCR previo. [Catálogo de agentes](../../agents/README.md)

| Integración | Evidencia para cerrar la prueba |
| --- | --- |
| LLM | Resultados y consumo de los tres casos anteriores con un proveedor configurado en ensayo. |
| WAHA | Sesión y número de ensayo vinculados. Mostrar regla fija, respuesta o escalamiento, deduplicación y recuperación tras reinicio. [Guía de WAHA](../whatsapp-waha.md) |
| n8n con IMAP | Buzón de ensayo y flujo activo con su manejo de errores. Mostrar XML, PDF con texto, escaneo y reintento del mismo aviso en la API. [Guía de n8n](../automatizaciones.md#facturas-por-correo-c3) |
| ONVO Pay | El adaptador ya está en `main`. Para la salida comercial, configurar las llaves en el VPS y registrar el webhook en `https://api.bvabusinessolution.com`; validar checkout, webhook firmado, activación y cancelación. La demo local puede usar la pasarela simulada. [Guía de pagos](../pagos.md) |
