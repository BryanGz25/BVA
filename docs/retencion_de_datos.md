# Retención de datos personales

Qué guarda BVA, quién lo ve y cuándo se elimina, en particular tras la baja de una cuenta (RF-08, Ley 8968).
El código que aplica la baja está en `bva-backend/src/services/accountErasure.ts`. Lo que se le comunica al
usuario está en `services/dataRetention.ts` (`RETAINED_AFTER_DELETION`).

## Al completar una baja

El super administrador la resuelve en `/admin` (`PATCH /api/admin/deletion-requests/:id`). En una sola
transacción:

| Dato | Qué pasa | Dónde |
| --- | --- | --- |
| Nombre, correo, contraseña, cuenta de Google | Se reemplazan (`Usuario eliminado`, `eliminado-<id>@anonimo.invalid`, contraseña inservible, `googleSub` vacío). La fila se conserva para que la bitácora siga coherente | `users` |
| Sesiones y tokens de agente | Se cierran. La IP y el navegador de cada sesión se borran | `sessions`, `agent_tokens` |
| Intentos de ingreso | El correo con que intentó entrar, la IP y el navegador se borran | `login_attempts` |
| Motivo de la baja | Se borra (texto libre, puede traer datos personales) | `deletion_requests.reason` |
| Lo que escribió al pedir una ejecución de un agente | Se reemplaza por «Dato eliminado por baja de cuenta» | `agent_runs.input_summary` |
| Pasos de ingreso pendientes y enlaces de recuperación | Se eliminan | `login_challenges`, `password_reset_tokens` |

La bitácora de la baja guarda cuántos registros se tocaron (`metadata.erased`), no su contenido. La prueba
está en `bva-backend/test/api.test.ts` («baja de cuenta…»).

## Lo que se conserva y por qué

| Dato | Por qué | Quién accede | Cuándo se elimina |
| --- | --- | --- | --- |
| Bitácora de auditoría (acción, fecha, IP) | Trazabilidad y seguridad | Super administrador; la empresa ve la suya | Sin plazo automático. **Por definir:** proponer 5 años |
| Constancia de consentimientos (versión, fecha, IP) | Prueba del consentimiento (Ley 8968) | Super administrador | Mientras pueda reclamarse; **por definir** con el abogado |
| Facturas, comprobantes y movimientos contables | Normativa tributaria (Código de Normas y Procedimientos Tributarios: 5 años) | La empresa y el super administrador | Al vencer el plazo tributario |
| Mensajes de WhatsApp que el usuario envió a clientes de la empresa | Son conversaciones de la empresa con sus clientes, no datos del usuario. Solo guardan su id (`sent_by`) | La empresa (según rol) | Cuando la empresa los borra o se da de baja la empresa |
| Resultados de los agentes | Son de la empresa (informes, borradores) | La empresa (según rol) | Igual que arriba |

## Limpieza automática (sin baja)

`services/maintenance.ts` corre al arrancar la API y cada hora:

- Intentos de ingreso: 90 días.
- Sesiones terminadas: 7 días.
- Pasos de ingreso y flujos de Google vencidos: 1 día.

Respaldos: 7 días en el VPS y 30 en el remoto (`deploy/respaldar.sh`). Una baja no borra los respaldos ya
hechos: los datos borrados desaparecen de ellos al cumplirse esos 30 días. Hay que avisarlo en la política de
privacidad.

## Verificación con una cuenta sintética

1. Cree un usuario de prueba en una empresa de ensayo, entre con él (con un intento fallido antes) y ejecute
   un agente escribiendo un nombre inventado.
2. Pida la baja con un motivo y resuélvala desde `/admin`.
3. Compruebe: no puede entrar, aparece como «Usuario eliminado» y el correo recibido lista lo que se conserva.
4. En la base de ensayo: `deletion_requests.reason` vacío, `sessions.ip` y `login_attempts.ip` en `0.0.0.0`,
   `login_attempts.identifier` sin `@` y `agent_runs.input_summary` sin el nombre inventado.

## Pendiente de decisión (con el abogado)

- Plazo de la bitácora de auditoría y de las constancias de consentimiento.
- Si al dar de baja **una empresa completa** se borran sus mensajes de WhatsApp, clientes y resultados de agentes
  (hoy la baja es por usuario; la de empresa no está automatizada).
