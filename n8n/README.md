# Flujos de n8n de BVA

JSON exportables de los flujos de automatización. Qué hace cada uno, cómo instalarlos y cómo probarlos: [`docs/automatizaciones.md`](../docs/automatizaciones.md).

| Archivo | Flujo |
| --- | --- |
| `workflows/bva-eventos-recibir-avisos.json` | `[BVA] eventos - recibir avisos de la API` |
| `workflows/bva-cuentas-bienvenida-y-bajas.json` | `[BVA] cuentas - bienvenida y bajas` |
| `workflows/bva-finanzas-tipo-de-cambio-diario.json` | `[BVA] finanzas - tipo de cambio diario` |
| `workflows/bva-sistema-avisar-errores.json` | `[BVA] sistema - avisar errores de flujos` |
| `workflows/bva-facturas-por-correo.json` | `[BVA] facturas por correo` |
| `workflows/bva-agentes-confirmacion-de-citas.json` | `[BVA] agentes - confirmación de citas` |
| `workflows/bva-agentes-cobros-semanal.json` | `[BVA] agentes - cobros semanal` |
| `workflows/bva-agentes-alertas-de-inventario.json` | `[BVA] agentes - alertas de inventario` |
| `workflows/bva-agentes-seguimiento-de-prospectos.json` | `[BVA] agentes - seguimiento de prospectos` |
| `workflows/bva-agentes-facturas-de-la-empresa.json` | `[BVA] agentes - facturas de la empresa` |
| `workflows/bva-agentes-salud-de-clientes.json` | `[BVA] agentes - salud de clientes (interno)` |
| `workflows/bva-agentes-informe-del-negocio.json` | `[BVA] agentes - informe semanal del negocio` |
| `workflows/bva-agentes-cierre-contable-mensual.json` | `[BVA] agentes - cierre contable mensual` |
| `workflows/bva-agentes-rutas-del-dia.json` | `[BVA] agentes - rutas del día` |
| `workflows/bva-agentes-ocupacion-semanal.json` | `[BVA] agentes - ocupación de la semana` |
| `workflows/bva-agentes-publicaciones-semanales.json` | `[BVA] agentes - publicaciones de la semana` |

Los JSON no traen credenciales, URLs de producción ni datos de clientes. Los valores `CAMBIAR…` se ajustan al importar.
