# Flujos de n8n de BVA

JSON exportables de los flujos de automatización. Qué hace cada uno, cómo instalarlos y cómo probarlos: [`docs/automatizaciones.md`](../docs/automatizaciones.md).

| Archivo | Flujo |
| --- | --- |
| `workflows/bva-eventos-recibir-avisos.json` | `[BVA] eventos - recibir avisos de la API` |
| `workflows/bva-cuentas-bienvenida-y-bajas.json` | `[BVA] cuentas - bienvenida y bajas` |
| `workflows/bva-finanzas-tipo-de-cambio-diario.json` | `[BVA] finanzas - tipo de cambio diario` |
| `workflows/bva-sistema-avisar-errores.json` | `[BVA] sistema - avisar errores de flujos` |

Los JSON no traen credenciales, URLs de producción ni datos de clientes. Los valores `CAMBIAR…` se ajustan al importar.
