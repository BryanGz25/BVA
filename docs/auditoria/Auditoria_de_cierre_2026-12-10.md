# Auditoría de cierre de BVA · 10 de diciembre de 2026

**Revisión auditada:** `main` en `9c1322a`. La revisión incluyó el repositorio, los documentos de FWD, las suites locales y consultas HTTPS de solo lectura.

BVA está publicado. Para cerrar la entrega de FWD, las prioridades son confirmar la aprobación de Angular, demostrar ocho agentes y tres workflows, y actualizar el plan de producción con las evidencias. La salida comercial también requiere validar los cobros, la capacidad de IA y la recuperación ante fallos.

## Entrega de FWD

| Prioridad | Pendiente | Evidencia de cierre |
| --- | --- | --- |
| Alta | Confirmar la aprobación de Angular. La consigna pide React salvo aprobación docente. En `main` se usa Angular 22 y la auditoría no encontró constancia de aprobación. | Incorporar la aprobación al expediente. Si sigue pendiente, confirmar la decisión con el profesor. El tag `respaldo-react-2026-12-08` conserva una versión React que requiere validación antes de presentarse. |
| Alta | Demostrar al menos ocho agentes funcionales. El catálogo tiene 16 y el guion detalla tres casos. La consigna ubica los agentes en `backend/services`. BVA usa un paquete de agentes integrado desde esa capa. | Ampliar el guion a ocho casos, registrar entradas, salidas, permisos, bitácora y modelo, y explicar la estructura al evaluador. |
| Alta | Demostrar tres workflows de n8n. Hay 16 JSON exportados. Falta comprobar tres recorridos de extremo a extremo en la instancia publicada. | Capturar la ejecución de cuentas, tipo de cambio y facturas por correo. En facturas, incluir XML, PDF con texto y manejo de una entrega fallida a la API. |
| Alta | Probar los recorridos por rol y dispositivo. La auditoría confirmó respuestas HTTPS públicas. | Capturas de escritorio y móvil, registro con consentimiento, recuperación, permisos, aislamiento entre dos empresas, segundo factor del superadmin, tipo de cambio desde el panel y baja de cuenta hasta la notificación. Preparar cuentas de prueba por rol para entrega privada al profesor. |
| Alta | Actualizar el plan de producción. La versión del 7 de diciembre menciona React y DeepSeek, deja resultados y conclusiones por completar y contiene afirmaciones contradictorias sobre el respaldo del proveedor. | Incorporar las dos URL, la arquitectura desplegada, los resultados públicos, las capturas y la revisión de Git evaluada. Confirmar la política de respaldo con el proveedor antes de describirla. |

Fuentes: [consigna FWD](<../instrucciones/Proyecto_Final_FullStack_FWD (1).pdf>), [requisitos del plan](../instrucciones/Plan_de_Produccion_FWD.pdf), [plan BVA](../anteproyecto/entregables/Plan_de_produccion_BVA.docx), [guion de demo](../agentes/Guion_de_demo_FWD.md), [automatizaciones](../automatizaciones.md).

## Operación y salida comercial

| Prioridad | Hallazgo | Evidencia de cierre |
| --- | --- | --- |
| Alta | El frontend se publica automáticamente y la API se despliega a mano. El equipo documentó una interrupción de ingreso durante ese desfase. La reversión documentada llama a `desplegar.sh`, que ejecuta `git pull --ff-only`. | Desplegar una revisión explícita, coordinar frontend y API y ensayar una reversión que conserve la revisión seleccionada. |
| Alta | Hay respaldo diario de MySQL documentado. Falta comprobar recuperación fuera del VPS y confirmar alertas externas. | Restaurar en un entorno aislado la base, los archivos subidos y la configuración de n8n. Registrar el tiempo de recuperación y comprobar las alertas. |
| Alta | El último estado documentado indica que ONVO en producción seguía en revisión. | Validar checkout, aviso firmado, activación, renovación y cancelación. Registrar el entorno de cada comprobación. |
| Alta | El equipo documentó saturación y tiempos de espera con Gemini en su plan gratuito. El catálogo señala que Atención y RAG requieren revisar modelo, cupo o precio para alcanzar el margen previsto. | Medir latencia, tasa de fallos y costo por ejecución con datos sintéticos. Ajustar modelo, cupo o precio según las mediciones. |
| Media | El flujo de facturas por correo marca el mensaje como leído antes de confirmar el registro en la API. Una falla intermedia puede dejar una factura pendiente de reproceso manual. | Demostrar cómo se identifica, recupera y reprocesa la factura sin duplicarla. |
| Media | La baja anonimiza nombre y correo y revoca accesos. Falta verificar la retención de datos personales que puedan quedar en motivos de baja, facturas, WhatsApp y resultados de agentes. | Documentar qué se conserva, quién accede y cuándo se elimina. Verificarlo con una cuenta sintética. |

Fuentes: [estado del proyecto](../Estado_del_proyecto_2026-12-01.md), [despliegue](../despliegue.md), [script de despliegue](../../deploy/desplegar.sh), [pagos](../pagos.md), [catálogo de agentes](../../agents/README.md), [resolución de bajas](../../bva-backend/src/controllers/adminGovernanceController.ts).

## Alcance por confirmar con el equipo

- RAG consulta el catálogo. La búsqueda en documentos propios sigue pendiente.
- Las facturas escaneadas requieren OCR previo.
- Las páginas de módulo, el mapa de flota con GPS y el expediente clínico siguen abiertos. Comparar estos puntos con el alcance comprometido en el anteproyecto antes de asignarlos al cierre.

Fuentes: [guion de demo](../agentes/Guion_de_demo_FWD.md), [matriz de roles y permisos](../roles_y_permisos.md).

## Evidencia de esta revisión

| Comprobación | Resultado |
| --- | --- |
| Producción pública | Portada, ingreso, registro, privacidad y términos respondieron por HTTPS. Las URL de panel y administración devolvieron HTTP 200. Queda por verificar la experiencia autenticada. |
| API | `/api/health/ready` devolvió HTTP 200 con la base disponible. El endpoint del tipo de cambio requirió sesión. |
| Agentes | 81 de 81 pruebas aprobadas. |
| Backend | Verificación de tipos y compilación correctas. 271 pruebas aprobadas y 6 de MySQL real omitidas en esta corrida. |
| Frontend | Lint y compilación correctos. Se prerenderizaron 13 rutas. La suite completa aprobó 370 de 371 pruebas, con un timeout en `/ingresar`. Al repetir el archivo de rutas de forma aislada, pasaron sus 13 pruebas. |
| Dependencias | `npm audit --omit=dev` reportó cero avisos en los tres paquetes. |

Sitio público: <https://bvabusinessolution.com/>. Estado de la API: <https://api.bvabusinessolution.com/api/health/ready>.

Quedaron fuera de la verificación dinámica los recorridos autenticados, la restauración de respaldos y las ejecuciones reales con Gemini, n8n/IMAP, WAHA y ONVO.

## Para revisar con Claude

1. Contrastar los pendientes con el commit actual y marcar cuáles ya tienen evidencia posterior a esta revisión.
2. Confirmar qué exige FWD en la entrega y qué corresponde al lanzamiento comercial. Registrar la decisión sobre Angular.
3. Revisar si el repositorio ya contiene evidencia de ocho agentes y tres workflows. Para cada recorrido pendiente, anotar el entorno, el rol y la evidencia necesaria.
4. Priorizar las correcciones de despliegue, reversión, recuperación de facturas y retención de datos. Citar el archivo o la prueba que respalda cada cambio de prioridad.

## Seguimiento del 10 de diciembre (salida comercial)

| Hallazgo | Estado | Cambio y evidencia |
| --- | --- | --- |
| Despliegue y reversión | Corregido en código; falta ensayo en el VPS | `deploy/desplegar.sh [revisión]` fija una revisión exacta, registra el historial y publica el sitio con `PAGES_DEPLOY_HOOK` solo después de que la API responde. `--revertir` vuelve a la revisión anterior. Guía: [despliegue](../despliegue.md#actualizar-y-revertir) |
| Respaldo y recuperación | Corregido en código; falta instalar cron, R2 y healthchecks | `deploy/respaldar.sh` (MySQL, archivos, n8n, WhatsApp y `.env`, cifrado, fuera del VPS y con aviso externo). `deploy/probar-restauracion.sh` restaura aislado, mide el tiempo y deja evidencia en `deploy/.restauraciones` |
| Facturas por correo | Corregido | Hallazgo adicional: el `id` era aleatorio y reprocesar duplicaba la factura. Ahora se deriva del contenido, hay 5 reintentos y está documentada la recuperación (marcar el correo como no leído). Prueba: `bva-backend/test/invoiceWorkflow.test.ts` |
| Retención tras la baja | Corregido | `services/accountErasure.ts` borra el motivo, IP y navegador de sesiones e intentos, el correo de los intentos, Google y las entradas de agentes. Prueba: `bva-backend/test/api.test.ts`. Política: [retención de datos](../retencion_de_datos.md) |
| Capacidad y costo de IA | Herramienta lista; falta medir | `npm run bench` en `agents/` mide latencia, fallos, costo y margen con datos sintéticos y el proveedor real |
| ONVO en producción | Pendiente (cuenta) | Tabla de validación con entorno por comprobación en [pagos](../pagos.md#validación-en-producción) |
| Documentación de IA | Corregido | `CLAUDE.md` indica Gemini en producción |

## Evidencia en producción (10 de diciembre, tarde)

| Comprobación | Resultado |
| --- | --- |
| Despliegue por revisión | `2fe3f86` y luego `a29aee3` con `deploy/desplegar.sh`. API arriba al segundo intento. `/api/health/ready` externo: 200 |
| Ensayo de reversión | `--revertir` `a29aee3` → `2fe3f86` en 6 s y vuelta a `main` en 9 s, con 200 externo en cada paso. Las dos revisiones tienen el mismo código de API (sin reconstrucción). Con cambios de código, el build tarda alrededor de 1 min |
| Respaldo completo | Paquete cifrado de 5 MB (MySQL, archivos, n8n, WhatsApp y `.env`) en `/home/bva/bva-respaldos`. Cron diario a las 3:30 (hora de Costa Rica) |
| Restauración aislada | 26 s; 60 tablas, 2 empresas, 2 usuarios, 11 migraciones y base de n8n presente. Registro en `deploy/.restauraciones` |
| Errores encontrados en la corrida real | El respaldo dejaba en `/tmp` la copia sin cifrar (con `.env`) y la prueba no detectaba la base de n8n. Corregidos en el PR #38. La copia del VPS se borró |
| Medición de Gemini | **Sin resultado.** La corrida (40 ejecuciones de atención y RAG) llevaba más de 20 min cuando se cortó la conexión y se perdió la salida. La duración ya sugiere latencias altas o tiempos agotados. Hay que repetirla |

### Bloqueos para la salida comercial

1. **ONVO no está configurado en producción** (no hay `PAYMENTS_PROVIDER` ni llaves en el VPS): hoy no se puede cobrar. Falta la afiliación y la validación con un cobro real ([pagos](../pagos.md#validación-en-producción)).
2. **El respaldo no sale del VPS** ni tiene alerta externa: faltan el bucket de Cloudflare R2 (rclone) y el check de healthchecks.io.
3. **Capacidad y margen de IA sin medir:** repetir `npm run bench` y decidir modelo, cuota o precio para atención y RAG.
4. **Publicación coordinada del sitio:** falta `PAGES_DEPLOY_HOOK` y apagar los despliegues automáticos de Pages.
