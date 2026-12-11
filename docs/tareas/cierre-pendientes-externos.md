# Cierre: pendientes que se hacen fuera del código

Estos pendientes de la [auditoría de cierre](../auditoria/Auditoria_de_cierre_2026-12-10.md) ya tienen el código listo. Falta hacerlos en el VPS, en Cloudflare o en n8n, con las cuentas del equipo, y guardar la evidencia. Cada paso remite a la guía que lo explica.

## 1. Tres demos de n8n de extremo a extremo

Guía: [automatizaciones](../automatizaciones.md). Se hacen en la instancia publicada (`n8n.<dominio>`), no en local.

- [ ] **Cuentas:** registrar una empresa de prueba en `/registro`. Capturar la ejecución de `[BVA] eventos` y `[BVA] cuentas`, y el correo de bienvenida.
- [ ] **Tipo de cambio:** ejecutar a mano `[BVA] finanzas - tipo de cambio diario`. Capturar la ejecución y el correo.
- [ ] **Facturas por correo:** enviar al buzón IMAP un XML de Hacienda y un PDF con texto. Capturar las dos ejecuciones y las facturas en *Admin → Finanzas* y en el panel de la empresa.
- [ ] **Facturas, entrega fallida:** apagar la API (`docker compose stop api`), enviar una factura y volver a encender la API. Mostrar el aviso de `[BVA] sistema - avisar errores de flujos` y cómo se reprocesa la factura sin duplicarla.
- [ ] Guardar las capturas en `docs/agentes/` o en la carpeta de entrega, con fecha y entorno.

## 2. Respaldo fuera del VPS y alerta externa

Guía: [despliegue → Respaldos y recuperación](../despliegue.md). El respaldo cifrado y la restauración aislada ya funcionan en el VPS. Falta sacarlos del VPS.

- [ ] Crear en Cloudflare R2 el bucket `bva-respaldos` y un token con acceso solo a ese bucket.
- [ ] En el VPS: `sudo apt install -y rclone && rclone config` (remoto `r2`, tipo S3/Cloudflare).
- [ ] Poner `BACKUP_REMOTE=r2:bva-respaldos` en `deploy/.env`.
- [ ] Crear en healthchecks.io un check con período de 1 día y gracia de 1 hora, y poner su URL en `BACKUP_PING_URL`.
- [ ] Correr `bash deploy/respaldar.sh` una vez a mano. Comprobar que el paquete aparece en R2 y que healthchecks marca «up».
- [ ] Restaurar desde R2 con `bash deploy/probar-restauracion.sh r2:bva-respaldos/<paquete>.tar.enc` y guardar el registro de `deploy/.restauraciones`.
- [ ] Guardar la clave del respaldo en el gestor de contraseñas del equipo, no solo en el VPS.

## 3. Publicación coordinada del sitio (`PAGES_DEPLOY_HOOK`)

Guía: [despliegue → Actualizar y revertir](../despliegue.md#actualizar-y-revertir).

- [ ] En Cloudflare Pages: *Settings → Builds → Deploy hooks*, crear un hook para la rama de producción.
- [ ] Copiar su URL en `deploy/.env` como `PAGES_DEPLOY_HOOK`. No subirla al repositorio.
- [ ] Apagar los despliegues automáticos de Pages en *Settings → Builds → Branch control*. Así el sitio se publica solo cuando la API ya respondió.
- [ ] Ensayar `bash deploy/desplegar.sh` y después `bash deploy/desplegar.sh --revertir`, y guardar el historial.

## 4. Lo que no depende del equipo técnico

- **Aprobación de Angular:** la consigna pide React salvo aprobación del profesor. Hay que pedir la constancia y agregarla al expediente. El tag `respaldo-react-2026-12-08` guarda la versión React.
- **Cobros reales:** PayPal (llaves *live* en `bva-backend/.env`, ver [pagos](../pagos.md)) y ONVO (afiliación pendiente, a cargo de Víctor).
