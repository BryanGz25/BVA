# C3 · Flujo de n8n de facturas por correo

**A cargo:** Codex · **Rama:** `feat/codex-n8n-facturas` desde `feat/unificar-paneles` · **PR hacia:** `feat/unificar-paneles` (o `develop` si ya entró el PR #4)

Origen: requisitos RF-22 a RF-24 de FWD, que piden 3 flujos de n8n (facturas, tipo de cambio y alta/baja de cuentas). Hoy hay 4 flujos en `n8n/workflows/`; **falta el de facturas**.

## Qué hacer

1. **Flujo** `n8n/workflows/bva-facturas-por-correo.json`, importable en n8n. Pasos:
   1. Disparador: llega un correo con una factura adjunta (PDF o XML de Hacienda) a un buzón IMAP.
   2. Extrae los datos básicos: emisor, cédula, número, fecha, total y moneda. El XML de Hacienda se lee directo; el PDF va como texto.
   3. Los envía a la API de BVA con la misma firma HMAC y marca de tiempo que usan los otros flujos. Revise cómo firman `bva-sistema-*.json` y `docs/automatizaciones.md`.
   4. Ante un error, reenvía el aviso al flujo de errores existente.
2. **Credenciales y datos de cada instalación:** use los mismos identificadores `CAMBIAR…` que los demás flujos. Nada de credenciales reales.
3. **Backend, solo si hace falta:** si la API no tiene un endpoint para recibir la factura, agréguelo:
   - validado y firmado, siguiendo el patrón del webhook de n8n existente;
   - guardando en el modelo de archivos o facturas si ya existe;
   - si no hay dónde guardarla, deje el endpoint registrando el evento en la bitácora y anótelo en el PR.
   - Con su prueba: firma válida, firma inválida y cuerpo mal formado.
4. **Documentación:** agregue el flujo a `docs/automatizaciones.md`, con qué hace, sus variables y cómo probarlo.

## No tocar

Archivos de agentes y pagos. No cambie la firma de los flujos existentes.
