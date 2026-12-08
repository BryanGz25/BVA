# Estado del proyecto BVA · 1 de diciembre de 2026 (actualizado el 8 de diciembre)

Documento para retomar el trabajo si se corta la sesión.

## 0. Cómo retomar (léalo primero)

> **Actualización 08/12/2026 (la más reciente; lo de abajo es historial).**
>
> **Git y producción:**
> - `main` y `develop` están iguales. La versión en producción está marcada con tags: `v1.0.0` (07/12) y `v1.1.0` (08/12).
> - `v1.1.0` trae el ingreso solo con correo y contraseña (rama `Angel`, PR #24 y #25). Ya está desplegada en el sitio y en la API.
> - **Al aceptar algo en `main`:** Cloudflare Pages publica el sitio solo, pero la API de Contabo se despliega a mano (`cd /opt/bva && bash deploy/desplegar.sh`). Si el cambio toca cómo hablan el sitio y la API, despliegue la API enseguida. El 08/12 el ingreso estuvo caído en ese intervalo.
> - Ramas nuevas siempre desde `develop` y PR hacia `develop`. El 07/12 entraron PR directo a `main` (#20 a #23) y hubo que emparejar `develop` a mano.
>
> **Qué está configurado en el servidor** (revisado el 08/12, solo si cada variable tiene valor, sin leerlo):
>
> | Tema | Estado en producción | Efecto |
> | --- | --- | --- |
> | Sitio, API, MySQL, n8n, HTTPS | Funcionando (Contabo + Cloudflare) | — |
> | Respaldo diario de MySQL | Funcionando (último: 07/12) | Falta probar una restauración |
> | ~~**SMTP**~~ | Configurado el 08/12 (Gmail de BVA, contraseña de aplicación) | Correo de prueba enviado desde producción |
> | **ONVO** (`ONVO_*`, `PAYMENTS_PROVIDER`) | **No está**; la cuenta entró en revisión el 08/12 | La compra de agentes queda deshabilitada con un mensaje; no se cobra nada. Las llaves de prueba funcionan en local |
> | ~~**`AGENTS_LLM_API_KEY`**~~ | Gemini desde el 08/12 (`v1.2.0`), un modelo por nivel de agente | En el **plan gratuito**: da "saturado" y se pasa del tiempo. Hay que agregar créditos antes de vender agentes |
> | WAHA (WhatsApp) | Contenedor `waha` y claves desde v1.3.0 (08/12) | Número de BVA conectado y respondiendo |
> | Textos legales publicados desde `/admin` | Ninguno | El sitio muestra el texto fijo con los datos de Cloudflare Pages |
> | WhatsApp del sitio | Número real en Cloudflare Pages | — |
>
> Las variables `VITE_*` del `.env` del servidor están vacías, pero no se usan: el sitio toma las suyas de Cloudflare Pages.
>
> **Secretos:** las llaves (SSH del VPS y `.env` del servidor) existen solo en la PC principal y en el servidor. Guárdelas en un gestor de contraseñas; nunca en el repositorio.
>
> **Actualización 07/12/2026.** `feat/cierre-agentes` protege el campo `contactoVerificado` en la API de ejecución y conserva la verificación del remitente en WAHA. La bandeja de WhatsApp, los archivos del panel y la vista de facturas recibidas ya están en `develop` (PR #19). Falta validar los recorridos con el proveedor de IA, WAHA y n8n/IMAP de ensayo.
>
> **Actualización 03/12/2026.** Precios nuevos con IVA; ingreso sin pistas del acceso del equipo BVA; regla de pago (5 días de gracia sin contratar nada, después se apaga la página); «Su página» en la ficha de empresa; **Facturación** en `/panel` para dueño y administrador (plan y agentes en una factura junta o separada, `GET /api/billing/statement`); menú del panel por grupos; resumen del superadmin con ingreso de planes + agentes y empresas al día, en gracia o vencidas; textos legales y despliegue de `develop` unidos a `main`; dependencias sin vulnerabilidades.
>
> **Actualización 02/12/2026 (léala primero).** Lo tachado (~~así~~) ya está hecho; no lo repita. Quién hace qué: [`tareas/README.md`](tareas/README.md). Reglas para agentes (Codex y otros): [`../AGENTS.md`](../AGENTS.md).
>
> **Estado de Git:**
> - `develop` tiene todo lo de hoy. `main` quedó igual a `develop` con el PR #3 y después recibió C8–C10 por `develop`; para llevarlos a `main` falta un PR `develop` → `main`.
> - No quedan PR abiertos salvo ese.
> - **Compañeros:** antes de seguir, `git checkout develop && git pull`, y creen sus ramas desde `develop` (no desde `main`).
>
> **Base de datos:** donde ya exista una base, corra `npm run migrate` (con respaldo previo). Hay migraciones nuevas: licencias pagadas, responsables del CRM, reglas de WhatsApp y paradas de reparto.
>
> **Hecho el 02/12 (70 commits en `develop`: 19 de Claude, 34 de Codex y 17 merges):**
> - QA en navegador, la página pública de Angel (`/sitio/:slug`) y el panel/admin de Bryan, con modo claro y oscuro.
> - Un solo panel de empresa, `/panel`; `/mi-negocio` redirige ahí.
> - **Compra de agentes de IA** (`docs/pagos.md`): tienda en `/panel`, cobro mensual, gracia, cupo por agente, prueba gratuita y «Venta de agentes» en `/admin`. Funciona con la pasarela simulada; **ONVO sigue pendiente** de una cuenta de pruebas.
> - C1 (Codex): mensaje para el error 429, CSV legibles, confirmar cancelación, calculadora y bitácora legible.
> - C2: el colaborador ve solo sus clientes y oportunidades.
> - C3: flujo de n8n de facturas.
> - C6: `/admin` con notas de seguimiento, consentimientos y agente 16.
> - C7: bitácora de agentes de todas las empresas y soporte a usuarios.
> - C8: WhatsApp con reproceso seguro, consumo en la bitácora y en el cupo, y respuestas fijas.
> - C9: logística con bajas que conservan el historial y rutas de reparto.
> - C10: suscripción vigente en las escrituras, con **5 días de gracia**, y pruebas del script `admin`.
> - **Pruebas contra MySQL real:** `npm run test:mysql` (ver `bva-backend/README.md`). Encontraron y se corrigió un interbloqueo en compras simultáneas.
>
> **Sigue sin hacer (código), en este orden y una a la vez:**
> 1. ~~Validación de entradas en middleware en el resto de las rutas.~~ (hecho el 04/12)
> 2. Separar `es.ts` por página (ya pasa de 4 100 líneas).
>
> **Necesita decisión del equipo:**
> - `POST /pages`: la matriz no aclara qué son las «páginas en blanco de módulo».
> - Mapa de flota: falta una fuente de GPS.
> - Expediente de pacientes: son datos de salud, que la ley trata con reglas especiales.
>
> **Necesita cuentas o datos externos** (ver la sección 3): ONVO, `AGENTS_LLM_API_KEY`, SMTP, dominio y servidor, WhatsApp real, datos legales y revisión del abogado, precios confirmados y factura electrónica.
>
> **Cómo trabajar con Codex:**
> - Lanzarlo con `codex exec -C <carpeta> --approve-for-me "<instrucción>" < /dev/null`. Sin `< /dev/null` se queda esperando entrada.
> - Cada tarea va en su propio worktree, en `C:\Users\prueba1\Desktop\bva-codex\cN`, con `node_modules` como enlace (junction).
> - Al terminar: quitar los enlaces con `cmd /c rmdir` **antes** de `git worktree remove`.
> - Revisar y verificar cada tarea antes de abrir su PR.

### Arrancar el proyecto después de apagar la PC

Desde el 08/12, MySQL es el servicio de Windows `MySQL84` y arranca solo (escucha solo en `127.0.0.1:3306`, datos en `C:\ProgramData\MySQL\MySQL Server 8.4\Data`). La base local `bva_saas` se creó de nuevo ese día, con migraciones y `npm run seed`. Las contraseñas locales están fuera del repositorio, en `C:\Users\prueba1\.bva-respaldos\`.

La base anterior sigue intacta en `C:\Users\prueba1\mysql-data`, la que se arrancaba a mano con `mysqld --datadir=…`. No la arranque al mismo tiempo que el servicio, porque usan el mismo puerto. En PowerShell, cada comando en su propia ventana:

```powershell
cd C:\Users\prueba1\Desktop\bva\bva-backend; npm run dev      # API en http://localhost:4000/api
```

```powershell
cd C:\Users\prueba1\Desktop\bva\bva-frontend; npm run dev     # Web en http://localhost:5173
```

### Estado de Git al escribir este documento

- `main` no se ha tocado. Todo el trabajo nuevo está en **`develop`** (51 commits por delante de `main`). **No se ha hecho push.**
- Había **dos agentes trabajando**:

| Rama | Qué hacía | Dónde |
| --- | --- | --- |
| `fix/qa-navegador` | Pruebas en navegador y corrección de errores. Tenía cambios sin commit | Carpeta principal del repo (es la rama activa) |
| `feat/pagos-agentes` | Compra automática de agentes con ONVO Pay | `.claude/worktrees/agent-aee8fc4ec0eb4a1a6` |

Si se cortaron los créditos, sus cambios siguen en esas carpetas. Para terminar:

1. ~~En cada una: revisar `git status`, correr las verificaciones y hacer commit.~~ (02/12: hecho; los pagos quedaron en `feat/pagos-agentes`)
2. ~~`git checkout develop`, luego unir `fix/qa-navegador`~~ (PR #2) y después `feat/pagos-agentes` (en curso).
3. Correr las verificaciones de la sección 5.
4. ~~Subir `develop` y abrir un pull request hacia `main`.~~ (PR #3)

**Cuidado al borrar worktrees:** algunos tienen enlaces (junctions) a `node_modules`. Quítelos con `cmd /c rmdir <carpeta>\node_modules` antes de borrar, o se borran las dependencias originales.

No suba `bva-frontend/package-lock.json` si solo cambian las marcas `"peer"` (cambio de npm previo), ni la carpeta `.claude/`.

### Cuentas y datos locales

- Usuarios de prueba: `owner|admin|agent|viewer@<negocio>.demo.bva.cr`, con negocio `selva-verde`, `sonria` o `cafe-la-esquina`.
- Superadmin de pruebas: `qa-admin@demo.bva.cr`. El superadmin real no se modificó.
- La contraseña de prueba **no se escribe en el repositorio**. La de la base nueva (08/12) está en `C:\Users\prueba1\.bva-respaldos\seed-local.txt`; la de la base anterior, en la conversación del 30/11. Para poner otra: `SEED_PASSWORD` con `npm run seed` solo crea los usuarios que falten; no cambia los existentes. El superadmin se crea con `ADMIN_PASSWORD=... npm run admin -- create correo "Nombre"`.
- Respaldos de MySQL en `C:\Users\prueba1\bva-respaldos\`:
  - `bva_saas-antes-migracion-2026-12-01.sql` (se tomó cuando la migración, que solo agrega columnas e índices, ya se había aplicado).
  - `bva_saas-antes-seed-2026-12-01.sql`.

---

## 1. Qué se hizo

### Recuperación tras el apagón
MySQL y la API se volvieron a levantar. Las credenciales no habían cambiado.

### Revisión profunda
Cinco agentes (requisitos de FWD, backend, frontend y agentes de IA, y dos recorridos en navegador). Resultado en [`auditoria/Pendientes_revision_2026-11-30.md`](auditoria/Pendientes_revision_2026-11-30.md).

### Implementado e integrado en `develop`

| Área | Qué quedó |
| --- | --- |
| Seguridad de agentes de IA | El agente de atención ya no entrega datos de terceros; tope real de 150 s y de tokens; protección contra instrucciones inyectadas; bitácora sin datos personales |
| Backend | Tokens revocados al desactivar usuarios; empresa de plataforma por indicador y no por slug; transacciones y auditoría; condiciones de carrera; firma de n8n con marca de tiempo; `/health/ready`; logs estructurados |
| Cuenta y usuarios | Registro de empresa con prueba de 14 días, recuperar y cambiar contraseña, perfil, gestión del equipo, área del colaborador, consentimientos, aviso de bajas |
| CRM | Clientes y prospectos, agenda, reservas, ventas e inventario, cobros, logística, plan, indicadores y exportación CSV |
| Admin | `/admin` conectado a la API real, licencias de agentes, suscripciones, pagos e ingresos |
| Panel | Estado, responsable y notas de solicitudes; tokens y aprobación de agentes; marca; redes sociales; tipo de cambio y clima |
| Matriz de permisos | Endpoints que faltaban, validación por middleware, agente 16 para el superadmin y `docs/roles_y_permisos.md` |
| WhatsApp (WAHA) | Webhook firmado y bandeja sin duplicados (apagado hasta configurarlo) |
| Sitio público | Precios y tabla comparativa, preguntas frecuentes, confianza, calculadora, SEO, analítica con consentimiento, Three.js solo en páginas de marketing |
| n8n y despliegue | 4 flujos exportados en `n8n/workflows/`, Docker Compose con respaldo diario, `docs/automatizaciones.md` y `docs/despliegue.md` |
| Base de datos | Migraciones versionadas y datos de ejemplo (`npm run seed`) |

### Última verificación del conjunto integrado (antes de los dos agentes en curso)

| Proyecto | Resultado |
| --- | --- |
| agents | 69/69 pruebas |
| bva-backend | typecheck y build correctos · 128/128 pruebas |
| bva-frontend | lint y build correctos · 208/208 pruebas |

---

## 2. En curso: compra automática de agentes (Claude, rama `feat/pagos-agentes`)

Pedido: administrar los agentes desde el panel, y que el cliente elija, pague y quede activado sin proceso manual.

### Decisiones tomadas

| Tema | Decisión |
| --- | --- |
| Pasarela | **ONVO Pay** |
| Cupo agotado | Se bloquea el agente y se venden 100 ejecuciones extra (₡2 900) |
| Cobro fallido | 5 días de gracia, luego se pausa hasta que pague |
| Prueba de 14 días | 1 agente a elegir, con tope de 50 ejecuciones |

### Lo que se está construyendo
- ~~Tienda en `/panel` → Agentes de IA: precio con IVA (13 %), pago, estado, consumo, extras, cancelación e historial.~~ (backend: Claude; pantalla: Codex, C4; rama `feat/pagos-agentes`)
- ~~Activación solo con el aviso de la pasarela (nunca por la redirección del navegador).~~ ~~Falta conectar el formato real de ONVO (ver `docs/pagos.md`).~~ (PR #20, 07/12: Checkout, cobro recurrente y webhook firmado; falta probarlo con llaves reales)
- ~~Cobro mensual automático, gracia, pausa y reactivación.~~
- ~~Cupo mensual aplicado en el servidor.~~
- ~~Sección en `/admin`: precios, cupos, compras, consumo, ingresos contra costo de IA, pausar y regalar.~~ (API: Claude; pantalla: Codex, C4)
- ~~Pago **simulado** solo en desarrollo para probar sin llaves.~~
- ~~`docs/pagos.md` con los pasos para activar ONVO.~~

### Cómo funcionaba antes (lo que se está corrigiendo)
- Las licencias las activaba BVA a mano.
- Suscripción y licencias iban separadas: un moroso seguía usando los agentes.
- El cupo de ejecuciones no se aplicaba: un cliente podía gastar sin tope el saldo de IA.
- Las ejecuciones extra se anunciaban pero no existían.
- La prueba no vencía ni incluía agentes.

### Sin verificar de ONVO
Su documentación no muestra los campos de cliente, algunas rutas de consulta ni los dominios para la CSP. Además mezcla `redirectUrl` y `successUrl`, y tiene dos formatos de webhook. Hay que probarlo con una cuenta de pruebas real.

---

## 3. Lo que falta de parte del equipo (datos y cuentas externas)

**No pegue llaves en chats ni las suba a Git: van en `.env`.**

- [ ] **Cuenta ONVO Pay:** llaves de prueba para empezar; las de producción exigen completar la afiliación. El código ya está (PR #20, 07/12); en el servidor faltan las variables `ONVO_*`.
- [ ] **Webhook de ONVO** registrado en su panel. La URL pública con HTTPS ya existe (`https://api.bvabusinessolution.com`).
- [x] ~~**`AGENTS_LLM_API_KEY`**~~ (08/12: Gemini, ver `agents/README.md`). Falta: **agregar créditos** en Google (el plan gratuito no aguanta y usa los datos para entrenar), crear una clave nueva y borrar la actual, pasar el nivel avanzado a un modelo Pro y **decidir el margen de atención y rag** (con Gemini Flash, a cuota llena, la IA se come el 75 % y el 63 % de la licencia).
- [ ] **Confirmar precios** de agentes y paquetes (siguen como propuestos; se les suma IVA).
- [ ] **Factura electrónica:** revisarlo con el contador.
- [x] ~~**WhatsApp real** (`VITE_CONTACT_WHATSAPP`).~~ (el sitio en producción ya muestra el número real)
- [ ] **Razón social, cédula jurídica, domicilio y hosting** (`VITE_LEGAL_*`). Probablemente ya están en Cloudflare Pages, porque el build de producción se detiene si faltan; confírmelo allí. El texto de hosting debe decir Contabo, Estados Unidos.
- [ ] **Abogado:** términos, privacidad, cookies y el nuevo texto de cobro recurrente.
- [ ] **Confirmar las promesas** de las preguntas frecuentes y de confianza (SINPE, tarjeta, plazos, correo, factura).
- [x] ~~**Dominio, servidor y HTTPS**; URLs de producción en el README.~~ (07/12: `bvabusinessolution.com` en Cloudflare + Contabo; ver `docs/guia-contabo-cloudflare.md`)
- [x] ~~**SMTP** para correos (recuperar contraseña, avisos).~~ (08/12: Gmail de BVA en producción y en la PC principal; probado con `correo:probar`)
- [ ] **Instancia de n8n** con credenciales; ajustar los identificadores `CAMBIAR…` de los flujos. La instancia ya corre en `n8n.bvabusinessolution.com`; falta confirmar dentro de n8n que los flujos estén importados y con credenciales.
- [x] ~~**Servidor WAHA**~~ (v1.3.0, 08/12: contenedor, claves, WhatsApp por empresa desde `/panel` y `/admin`, empresa de plataforma BVA con el servicio activo).
- [x] ~~**Número de BVA vinculado**~~ (08/12: número dedicado conectado; el bot respondió la primera prueba cotizando con el catálogo de BVA, 34 productos con los precios del sitio).
- [ ] **Empresa BVA en el panel**: activar el módulo Agentes de IA y crear un usuario dueño para ver la bandeja de WhatsApp.
- [ ] **Cobro de la mensualidad de WhatsApp** (₡9 900 sin IVA por empresa): a mano hasta que ONVO esté aprobado.
- [ ] **Entrega FWD:** capturas, usuarios de prueba por rol, URL pública.
- [ ] Proveedor de analítica, enlace para agendar llamadas y Google Business Profile.
- [ ] Casos de éxito y reseñas reales, con autorización.

---

## 4. Lo que sigue sin hacer (código)

- Endpoints `/pages` y `/fleet/positions` (falta fuente GPS); ~~rutas de reparto; borrado de camiones y conductores~~ (hecho por Codex, rama feat/codex-logistica); expediente de pacientes.
- ~~Restringir al colaborador a «sus» clientes y oportunidades. **Asignado a Codex ([C2](tareas/codex-2-colaborador-sus-clientes.md)).**~~ hecho por Codex, rama feat/codex-colaborador-asignados
- ~~Vista agregada de la bitácora de agentes y soporte de usuarios para el superadmin (C7).~~ hecho por Codex, rama feat/codex-soporte-superadmin
- ~~C6: pantallas de notas de BVA, consentimientos agregados y agente 16~~: hecho por Codex, rama feat/codex-pantallas-admin.
  - La API permite editar notas, pero no ofrece estado; el resumen de consentimientos no incluye versiones.
- ~~Pantallas de textos legales~~ (hecho por Víctor, en `main` el 03/12); ~~faltan archivos y bandeja de WhatsApp~~ (PR #19, 04/12).
- ~~WAHA: reglas fijas, reproceso de mensajes atascados y registro de consumo en `agent_runs`.~~ hecho por Codex, rama feat/codex-waha
- Archivos: antivirus, conexión con el agente de facturas y respaldo del volumen.
- ~~Exigir suscripción vigente en las rutas que la matriz marca así (los pagos de agentes cubren solo los agentes).~~ hecho por Codex, rama feat/codex-suscripcion-vigente
- ~~Validación por middleware en el resto de las rutas.~~ hecho por Claude el 04/12: ningún controlador valida; esquemas por área en `bva-backend/src/validators/`, reglas con base de datos en `src/services/`, y `test/architecture.test.ts` lo vigila.
- ~~Flujo de n8n para facturas por correo. **Asignado a Codex ([C3](tareas/codex-3-n8n-facturas.md)).**~~ — hecho por Codex, rama feat/codex-n8n-facturas
- Agente `rag` con documentos propios.
- Redis para límites con varias instancias; caché de sesiones.
- ~~Pruebas contra MySQL real~~ (02/12: `npm run test:mysql`, 6 pruebas; encontraron y se corrigió un interbloqueo con dos compras simultáneas). ~~Falta la del script `admin`.~~ hecho por Codex, rama feat/codex-suscripcion-vigente
- ~~Probar Docker~~ (07/12: producción corre en Docker Compose en el VPS, con respaldo diario) y restaurar un respaldo (sigue pendiente).
- Separar `es.ts` por página; blog de SEO local; agente de demostración en el sitio.
- ~~Trabajar con pull requests en lugar de merges locales.~~ (02/12: PR #2, #3 y #4)

- ~~Detalles de las pruebas en navegador (429, CSV, confirmar cancelación, calculadora, bitácora legible). **Asignado a Codex ([C1](tareas/codex-1-detalles-qa.md)).**~~ hecho por Codex, rama fix/codex-detalles-qa (sin PR; commits locales).
- ~~Unificar `/panel` y `/mi-negocio`.~~ (02/12: PR #4)

Decisiones por revisar del CRM: cobros y logística quedaron bajo el módulo `commerce`; el auditor ve el CRM con datos personales ocultos aunque la matriz no se lo da. C2 resuelto: el colaborador solo puede editar sus clientes según creador o vínculo asignado.

---

## 5. Verificaciones antes de dar algo por terminado

```powershell
cd agents; npm test
cd ..\bva-backend; npm run typecheck; npm test; npm run build
cd ..\bva-frontend; npm run lint; npm test; npm run build
```

Con la API arriba, `http://localhost:4000/api/health/ready` debe responder `{"status":"ok","database":"ok"}`.
