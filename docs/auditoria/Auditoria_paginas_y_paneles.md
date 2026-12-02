# Auditoría: página blanca, página modular y paneles

30 de noviembre de 2026 · rama `Angel` · para Ángel, Bryan y Víctor

## 1. Qué hay hoy

| Pieza | Estado | Dónde |
| --- | --- | --- |
| Asistente de página blanca | 7 pasos, vista previa en vivo, 6 rubros, 3 diseños, planes | `components/blankPreview/`, `utils/blankPreview.ts` |
| Asistente de página modular | 5 pasos, panel de prueba, módulos que se prueban, mensualidad con tope | `components/modularPlan/`, `utils/modularPlan.ts` |
| Página pública del cliente | Un solo renderizador para la blanca, la modular y el panel de admin | `components/clientSite/PreviewSite.tsx`, `utils/siteModel.ts` |
| Panel `/admin` | Interfaz completa, pero con **datos de ejemplo** (`config/adminDemo.ts`) | `pages/AdminPage.tsx`, `hooks/useAdminPanel.ts` |
| Backend | Rutas reales para empresas, módulos, solicitudes, bitácora, seguridad, campañas y agentes | `bva-backend/src/routes/index.ts` |

## 2. Lo que se agregó en esta rama

- **Recorrido «Cómo funciona»** en `/servicios`, con efecto scroll y botón «Continuar» en cada capítulo: qué es BVA, la página blanca, la modular, la solución a la medida y el acompañamiento. Termina en **los tres caminos** (también en la portada): `components/story/`.
- **«Construyamos su idea»** (`/servicios/a-la-medida`): asistente de 5 preguntas para sistemas, apps, automatización, IA o integraciones. Arma «Su idea en una hoja» en vivo y **sugiere el camino más simple** (blanca, modular o a la medida). Si la página modular ya resuelve la idea, lo dice. Envía al formulario con el resumen y entrega un código de seguimiento. Archivos: `utils/customIdea.ts`, `components/customIdea/`.
- **Galería de ejemplos** (`/servicios/ejemplos`): 8 páginas en vivo (4 blancas y 4 modulares) con filtros por tipo y rubro, visor en grande para computadora y celular, y «Usar este ejemplo», que abre el asistente ya armado. Para agregar un ejemplo basta con una fila en `config/gallery.ts`.
- **«Estamos para servirle»**: WhatsApp, formulario, correo y seguimiento en una sola franja (`components/contact/ReachUs.tsx`).
- Antes: recorrido guiado en los asistentes, seguimiento de solicitudes con código y documentos legales.

## 3. Hallazgos

### Página blanca: escalabilidad
1. **El borrador es «plano».** `Draft` tiene campos fijos (`headline`, `lead`, una lista `items`, `hours`, `address`). Para sumar una sección editable (galería, opiniones, preguntas, equipo, mapa) hay que tocar el tipo, el reductor, los pasos, la validación y el renderizador.
2. **Las secciones dependen solo del plan.** `BLANK_SECTIONS` en `siteModel.ts` decide qué se muestra. El cliente no puede ocultar, reordenar ni elegir secciones.
3. **El contenido de «Nosotros», las opiniones, la galería y las preguntas no se edita.** Sale de `clientSite.extras[rubro]`.
4. **Los rubros son 6, fijos en `es.ts`.** «Otro tipo de negocio» no tiene una plantilla genérica real.
5. **El `switch` de `PreviewSite.render`** obliga a editar el componente por cada sección nueva.

### Página modular
6. Los módulos agregan secciones bien (`sectionsFor`). Pero en el panel de prueba (`PanelPreview`) **no se ve la página pública**: la persona no ve cómo queda su sitio con los módulos que activa. El panel de admin sí lo hace, con `AdminSitePreview`.
7. No se puede comparar el plan actual con otro. Por ejemplo: «con 1 módulo más ahorra X».

### Paneles
8. `/admin` funciona en modo demostración aunque haya una sesión real. Solo el login y el logout usan la API.
9. `httpClient` no tiene PATCH, PUT ni DELETE.
10. Varias rutas no tienen interfaz: historial de ingresos, sesiones activas, notas de solicitudes, ejecuciones de agentes (rama `victor`).
11. No existe un panel para los usuarios de empresa (`/panel`). Después del login de un cliente no se navega a ninguna parte.

### Seguridad (verificado en el código)
12. El webhook de n8n se llama desde el navegador (`services/contactService.ts`). Debe llamarlo el backend, con un secreto.
13. `POST /users` no queda en la bitácora (`userController.ts`).
14. Bloquear, liberar y cerrar sesiones no pasan la transacción de la bitácora (`adminSecurityController.ts`).
15. El guard de IP bloqueada compara `/admin/auth/login` en forma literal. Con mayúsculas o barra final se salta (`httpSecurity.ts`).
16. El frontend no tiene CSP ni `_headers`.
17. La cookie `SameSite=Strict` exige que la API y el sitio estén en el mismo sitio al desplegar (dominio propio o proxy `/api`).

## 3 bis. Hecho en la segunda tanda (30/11)

- **Página blanca por bloques.** Registro en `config/blocks.ts` (plan mínimo, fijos, editor de cada bloque) y lógica pura en `utils/blocks.ts`. Paso nuevo **«Secciones»** en el asistente, con estas opciones:
  - mostrar u ocultar, reordenar y editar los textos de cada sección;
  - las secciones de un plan superior aparecen con candado y «Probar con el plan…».
  El renderizador (`components/clientSite/sectionRegistry.tsx`) reemplaza el `switch` de `PreviewSite`. Los borradores guardados antes se abren con todas las secciones.
- **El mismo editor en el panel**: el detalle de cada empresa con página blanca tiene «Secciones de la página» (`components/admin/AdminBlocks.tsx`).
- **Agentes de IA**: página `/servicios/agentes` con el catálogo y los paquetes de la cartera de Víctor (`config/agents.ts`, precios de referencia) y una franja en los tres caminos. En el panel, licencias por empresa con su uso del mes y alerta al 80 % del cupo, más el catálogo con los mismos precios que ve el público.
- **Legal en las páginas de los clientes**: en el pie hay avisos generados con el nombre del negocio (privacidad con el negocio como responsable y BVA como encargado, cookies y uso de IA si tiene chat). El formulario del sitio del cliente exige consentimiento.
- **Sesión**: el panel avisa el último minuto y cierra a los 5 minutos sin actividad, igual que el servidor. Mientras hay actividad renueva la sesión y, al cerrarla, `/ingresar` explica por qué (`hooks/useIdleSession.ts`).
- **Recorridos guiados** también en la galería y en agentes. **Galería**: corregidas las miniaturas que salían en blanco.

## 3 ter. Hecho en la tercera tanda (30/11)

- **Panel de empresas `/panel`** (`pages/PanelPage.tsx`, `components/panel/`). Cada rol ve solo lo suyo y el servidor aplica los mismos permisos. Tiene estas pestañas:
  - Inicio.
  - Solicitudes de sus clientes, con datos reales y aisladas por empresa; el visor no las ve.
  - Módulos y agentes.
  - Equipo: lista de usuarios y alta, donde solo un dueño crea otro dueño.
  - Mis datos y privacidad: descargar los datos y pedir la baja con contraseña.
  También cierra la sesión a los 5 minutos sin actividad.
- **Backend**:
  - `GET /tenant`, `GET /tenant/requests`, `GET /users`, `GET/POST /account/deletion-requests` y `GET/PATCH /admin/deletion-requests`. Completar una baja anonimiza la cuenta y cierra sus sesiones.
  - Modelo `DeletionRequest` (tabla nueva, que `sync()` crea sin tocar las existentes).
  - `npm run seed` con 3 empresas y un usuario por rol.
- **Seguridad**:
  - el alta de usuarios queda en la bitácora;
  - el guard de IP ya no se salta con mayúsculas ni con barra final;
  - el aviso a n8n lo envía el backend, firmado con HMAC (antes salía del navegador);
  - `public/_headers` con CSP y HSTS;
  - los mensajes de error del servidor llegan a la pantalla.
- **Panel de admin**: pestaña «Bajas de cuenta», con datos reales de la API.
- **Página blanca y modular**:
  - ilustraciones propias por rubro (portada y galería, en `public/img/rubros/`);
  - vista «Mi página» en el armado modular.
- **Arreglo general**: los mensajes de error de los formularios salían grises, porque la clase `text-muted` le ganaba a `text-error`.

## 3 quater. Integración de la rama de Víctor y auditoría (30/11)

- **Rama `victor` integrada**: agentes de IA (paquete `agents/`, 16 agentes), registro de licencias y ejecuciones (`agent_licenses`, `agent_runs`), tokens de agente, WAHA (WhatsApp) y la API externa del tipo de cambio (Hacienda/BCCR). Cubre requisitos del curso. Conflictos resueltos conservando ambos lados. Pruebas: agents 39 y backend 62.
- **Panel de empresas, pestaña «Agentes de IA»** con datos reales:
  - agentes con y sin licencia;
  - bitácora de ejecuciones;
  - probar un agente con su entrada de ejemplo, si el servidor tiene `AGENTS_LLM_API_KEY`.
  Las licencias se activan con `npm run agents:license -- <empresa> <agente>`.
- **Auditoría automática** de las 17 pantallas públicas, las 6 pestañas de `/panel` y las 11 de `/admin`, en 360, 768 y 1440 px: sin desbordes horizontales, sin imágenes rotas, con un solo h1 por pantalla, sin controles sin nombre accesible y sin errores de consola.
- **Pendiente**:
  - el encabezado dice «Iniciar sesión» aunque haya sesión;
  - el resto de pestañas de `/admin` siguen con datos de ejemplo;
  - falta el despliegue en el mismo dominio;
  - faltan los 3 workflows de n8n exportados (Víctor);
  - falta un panel de super administrador para activar licencias (hoy por consola).

## 4. Propuesta: página blanca por bloques (implementada en 3 bis; pendiente el backend)

La idea es que **una página sea una lista de bloques tipados**: el mismo esquema sirve para la vista previa, la galería, el panel de admin y la página real del cliente (`GET /tenants/:slug/site`).

```ts
type Block =
  | { id: string; type: 'hero'; headline: string; lead: string; cta: string; cover: string }
  | { id: string; type: 'items'; title: string; items: { name: string; price: string; photo?: string }[] }
  | { id: string; type: 'about'; title: string; text: string }
  | { id: string; type: 'testimonials'; items: { name: string; text: string }[] }
  | { id: string; type: 'gallery'; photos: string[] }
  | { id: string; type: 'faq'; items: { q: string; a: string }[] }
  | { id: string; type: 'contact'; whatsapp: string; hours: string; address: string }
  | { id: string; type: 'module'; module: ModuleKey } // secciones de la modular

type SiteSchema = { version: 2; brand: Brand; theme: Theme; blocks: Block[] }
```

- **Registro de bloques** (`config/blocks.ts`): por cada tipo, su renderizador, su editor, su contenido por defecto, su validación y los planes en que está disponible. Agregar un bloque nuevo es agregar una entrada al registro, sin tocar el reductor ni `PreviewSite`.
- **Rubros como datos**: una plantilla es un `SiteSchema` inicial. «Otro negocio» parte de una plantilla genérica con textos guía. Más rubros = más archivos de datos.
- **Paso «Secciones» en el asistente**: encender, apagar y reordenar bloques (con botones subir y bajar, accesibles por teclado). El plan solo limita cuáles se ofrecen.
- **Migración**: `restoreState` convierte el borrador v1 a v2, para que nadie pierda lo que tenía guardado.
- **Backend (Bryan)**: guardar el `SiteSchema` como JSON validado en `tenants` o en una tabla `tenant_sites`, servirlo en `/tenants/:slug/site` y agregar `custom` al ENUM `OFFERINGS` (hoy la idea a la medida llega como consulta).

## 5. Propuesta: paneles

1. **Conectar `/admin` a la API** con `services/adminService.ts` y un hook por recurso (estados carga, error, vacío y datos). Si llega un 401, ir a `/ingresar`.
2. **Bandeja de solicitudes** como pantalla principal: filtros, detalle lateral, estado, responsable, notas y código de seguimiento. Es lo que conecta los asistentes con el trabajo diario.
3. **Seguridad**: bloqueos, sesiones activas e historial de ingresos, cada acción con confirmación.
4. **Visual**: barra lateral fija, resumen con cifras reales y un minigráfico, tablas que en celular pasan a tarjetas, y estados vacíos con una acción.
5. **Panel modular de prueba**: un botón «Ver mi página» que muestre `PreviewSite` con los módulos activos, igual que en el panel de admin.

## 6. Orden sugerido

| Para | Qué | Quién |
| --- | --- | --- |
| 3/12 | Integrar `victor` y `Angel` a `main` por PR; bandeja de solicitudes real; seed de datos | Bryan, con Ángel en las vistas |
| 3/12 | Arreglos de seguridad 12 a 16 | Bryan; CSP: Ángel |
| 9/12 | Página blanca por bloques (sección 4) y panel de empresa `/panel` | Ángel (frontend), Bryan (API) |
| 9/12 | 3 workflows de n8n exportados; despliegue en el mismo dominio | Víctor, Bryan |

## 7. Pruebas en el navegador (1/12/2026, rama `fix/qa-navegador`)

Recorrido con Playwright sobre la web (`:5173`), la API (`:4000`) y la base MySQL local, creando y editando datos con el prefijo «Prueba QA». Capturas en [`capturas-2026-12-01/`](capturas-2026-12-01/).

### Lo probado

- **Sitio público** (1366 y 390 px): inicio con precios y preguntas frecuentes, servicios y asistentes, galería, plataforma, agentes y calculadora, contacto y seguimiento con código, documentos legales, 404, registro de `qa-empresa`, recuperar y restablecer (con enlace inválido). Sin errores de consola, peticiones fallidas inesperadas, imágenes rotas ni desbordes.
- **`/panel`** con dueño, administrador, colaborador y solo lectura: clientes, prospectos, solicitudes (estado, responsable, nota, convertir), reservas y propiedades, agenda, pedidos e inventario, cobros, logística, redes sociales, plan, marca, equipo, tokens de agente, perfil, privacidad, exportar CSV y Atrás/recargar con `?tab=`.
- **Permisos**: cada rol ve solo sus pestañas; la API responde 403 a las llamadas directas sin permiso; el solo lectura recibe los datos personales ocultos también en el CSV.
- **`/admin`**: resumen, empresas (alta, datos, módulos, suspender), licencias (verificadas en el panel de `selva-verde`), suscripciones, pagos e ingresos, solicitudes, promociones (visibles en `/tenants/:slug/site`), bitácora, baja de cuenta completa y seguridad (bloquear, liberar, cerrar sesión).
- **390 px**: panel (todos los roles y las tres empresas de ejemplo) y admin.

### Hallazgos corregidos

| Gravedad | Hallazgo | Corrección |
| --- | --- | --- |
| Crítica | En MySQL la sesión se cerraba sola cuando dos peticiones llegaban en el mismo segundo (por ejemplo al abrir «Agentes de IA»). Sequelize cuenta filas cambiadas (`-FOUND_ROWS`) y `Session.touch` tomaba 0 como sesión vencida. Las pruebas en SQLite no lo detectaban. | La vigencia se decide leyendo la fila (`models/security.ts`), con prueba. |
| Media | `/admin` desbordaba 239 px en celular en las secciones con tablas. | `min-w-0` en `AdminCard`. |
| Media | El admin mostraba números en vez de nombres (bitácora, solicitudes, promociones, sesiones y bajas) y la promoción pedía el «número de empresa». | La API entrega nombre y correo (`utils/names.ts`); la promoción usa una lista de empresas. |
| Baja | El error de abono mostraba el saldo como `40000.00`. | Se escribe en colones. |
| Baja | «Anulado» y «Pagado» en citas, reservas y cuentas (femenino). | Nombres propios por recurso. |
| Baja | La ocupación usaba punto decimal (`8.3 %`). | `8,3 %`. |

### Pendiente u observado (sin cambiar)

- Con el límite global (600 peticiones por IP cada 15 minutos) el admin muestra «Revise su conexión» ante un 429; conviene un mensaje propio y revisar el límite si varias personas comparten IP.
- Los CSV exportan los valores internos (`web`, `in_route`) y las fechas en ISO.
- «Cancelar» una suscripción no pide confirmación (se puede reactivar).
- La calculadora de ahorro limita el cálculo, pero deja escrito un valor fuera de rango (999 horas, costo negativo).
- La bitácora muestra los códigos de acción (`tenant.update`).
- Los documentos legales conservan `[RAZÓN SOCIAL]`, `[CÉDULA JURÍDICA]` y `[DIRECCIÓN]` (ya anotado).
- Sin probar: ejecutar un agente (no hay llave del proveedor de IA), el correo y un enlace real de restablecimiento, WhatsApp/WAHA, n8n, subida de archivos (sin pantalla) y el bloqueo por intentos fallidos.
- Quedaron datos de prueba en la base local: «Prueba QA…», las empresas `qa-empresa` y `qa-admin-sa` (suspendida), dos licencias nuevas en `selva-verde` y una promoción pausada.
