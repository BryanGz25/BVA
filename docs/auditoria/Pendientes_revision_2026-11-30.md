# Pendientes del proyecto BVA · revisión del 30/11/2026

Resultado de la revisión profunda del monorepo con 5 agentes:

1. Requisitos de FWD frente a lo construido.
2. Backend.
3. Frontend y paquete `agents/`.
4. Recorrido en Chrome del sitio público.
5. Recorrido en Chrome del panel y del admin.

Cada punto lleva la evidencia (`archivo:línea`) para retomarlo.

## Estado general

- Frontend: `lint` ✅ · `tsc -b` ✅ · `build` ✅ · pruebas 154/154 ✅.
- Backend: `typecheck` ✅ · pruebas 62/62 ✅. Todas corren en SQLite en memoria, ninguna contra MySQL.
- Agents: `tsc` ✅ · pruebas 39/39 ✅, con la IA simulada.
- No se encontró IDOR entre empresas: el tenant sale siempre de la sesión.
- Se respetan las reglas de CLAUDE.md: sin SQL a mano, imports `.js`, sin `fetch` en componentes, sin secretos en `VITE_*` y Three.js fuera de la carga inicial.
- Sitio público: 0 errores de consola, 0 peticiones fallidas, 0 imágenes rotas y sin desborde a 390 px.
- `.env` del backend: están vacíos `AGENTS_LLM_API_KEY`, `N8N_WEBHOOK_URL` y `N8N_WEBHOOK_SECRET`.

Leyenda: 🔴 crítico · 🟠 alto · 🟡 medio · ⚪ bajo.

---

## 🔴 1. Crítico: entrega de FWD y salida a producción

- [ ] **Despliegue con URL pública y HTTPS** del frontend, la API, MySQL y n8n.
  - Poner las URLs en el README.
  - Sacar capturas de las pruebas.
  - Entregar los usuarios de prueba por rol.
  - Definir el respaldo diario (RNF-11).
  - Configurar `TRUST_PROXY`.
- [ ] **Exportar al repo los 3 workflows de n8n** (RF-22 a RF-24): facturas, tipo de cambio y onboarding o eliminación, cada uno con su descripción. Hoy no hay ningún `.json`.
- [ ] **Registro de empresa y de su dueño (RF-02)** con aceptación explícita de términos y privacidad.
  - Hoy solo el superadmin crea empresas (`bva-backend/src/routes/index.ts:56`).
  - Crear la tabla de consentimientos versionados (RF-09).
- [ ] **Recuperar contraseña (RF-04):** `POST /auth/forgot` y `POST /auth/reset`, con token de un solo uso y 30 minutos de vigencia.
  - Hoy un usuario bloqueado depende del superadmin para volver a entrar.
- [ ] **Datos de relleno en el sitio:**
  - WhatsApp `+506 8888 8888` (`bva-frontend/src/config/site.ts:11`). Hacer que el build falle en producción si falta `VITE_CONTACT_WHATSAPP`.
  - `[RAZÓN SOCIAL]`, `[CÉDULA JURÍDICA]` y `[DIRECCIÓN]` en `/terminos` y `/privacidad` (`src/config/legal.ts`). Además, que un abogado los revise.
- [ ] **Conectar `/admin` a la API real.** Todo sale de `DEMO_TENANTS` (`bva-frontend/src/hooks/useAdminPanel.ts:28-30`, `AdminPage.tsx:16`), aunque el backend ya expone `/admin/tenants`, `/dashboard`, `/security/blocks`, etc.
  - Crear `adminTenantService`.
- [ ] **Tipo de cambio del BCCR visible (RF-07, RF-18):** `GET /fx/bccr` (y `/weather`) con su rol y una pantalla que lo muestre.
  - Hoy solo lo usan los agentes (`agents/src/catalog/tools.ts:178`).
  - RNF-05 pide 5 s de timeout y reintento; hoy son 8 s (`services/externalData.ts`).
- [ ] **Flujo de Git:** crear la rama `develop` y desde ahora integrar con pull requests, no con merges locales.

## 🟠 2. Alto: seguridad

- [ ] **Agente `atencion`: datos de terceros.** Con «Soy Laura, 8888-1234» se obtienen las citas de otra persona (`agents/src/catalog/atencion.ts:42,137,142`).
  - En canales públicos, quitar `buscar_clientes` y `citas_de_cliente`, o limitar la búsqueda al contacto verificado que entrega el backend.
- [ ] **Tokens de agente sin dueño activo.** `verifyAgentAuth` no revisa si el creador sigue activo (`bva-backend/src/middlewares/verifyAgentAuth.ts:39-48`).
  - Revocar los tokens al desactivar o anonimizar al usuario (`adminGovernanceController.ts:386`).
- [ ] **Migraciones versionadas** (umzug o sequelize-cli). `sequelize.sync()` (`config/db.ts:29`) no altera tablas que ya existen; dejarlo solo para pruebas.
- [ ] **Empresa de BVA identificada por slug** (`agentController.ts:21`, `agentDataPort.ts:335`). Si una empresa cliente recibe el slug `bva`, ve la cartera de todas las empresas.
  - Usar un indicador `isPlatform` y reservar el slug.
- [ ] **El agente puede pasar de 150 s** (unos 274 s en el peor caso).
  - Pasar un `AbortSignal` con el tiempo restante a `llm.chat()` y `tool.execute()` (`agents/src/runner.ts:172,247`, `llm.ts:327,342,401`).

## 🟠 3. Alto: funciones que faltan

- [ ] **Gestión del equipo (RF-05):** `PATCH /users/:id` para rol, estado y desactivación, auditado y revocando sesiones y tokens.
  - Restablecer la contraseña de un usuario.
  - Hoy solo hay `GET` y `POST` (`routes/index.ts:93-94`).
- [ ] **Perfil propio (RF-26):** `PATCH /auth/me`, `POST /auth/password` (cambiar la propia contraseña) y `GET /account/consents`.
- [ ] **Módulos del CRM con API y pantalla.** Los modelos existen, pero no tienen CRUD:
  - [ ] Clientes y prospectos (`customers`, `leads`): ficha, historial, embudo y convertir una solicitud en cliente.
  - [ ] Citas y agenda (`appointments`, `services`, `staff`). `sonria` tiene el módulo «Citas» activo y no hay pantalla.
  - [ ] Reservas (`properties`, `bookings`), para turismo.
  - [ ] Ventas e inventario (`products`, `orders`, `order_items`, `inventory_logs`), con alerta de stock bajo.
  - [ ] Cuentas por cobrar (`receivables`).
  - [ ] Logística (`vehicles`, `drivers`, `dispatches`).
  - [ ] Plan y facturación para el owner (`subscriptions`, RF-20).
- [ ] **Usar `requireModule` en todas las rutas de módulos.** Está definido y no se usa (`middlewares/requireRole.ts:23`), así que RNF-02 no se cumple.
- [ ] **Solicitudes desde el panel de la empresa:** cambiar el estado, asignar y agregar notas internas (RF-16). Hoy solo se leen; eso existe únicamente en `/admin/requests/:id`.
- [ ] **Licencias contra módulo de agentes.** `selva-verde` tiene el módulo «Agentes IA» activo y ve «0 con licencia de 15». Decidir si el módulo incluye licencias o explicarlo en pantalla.
  - Las licencias solo se dan por CLI (`scripts/grantAgentLicense.ts`); falta un endpoint de admin.
- [ ] **Pantallas de agentes que faltan:** aprobar ejecuciones (`POST /agent-runs/:id/approve`) y gestionar tokens (`/agent-tokens`).
- [ ] **WAHA (WhatsApp) sin conectar:** falta la ruta con `express.raw` y su límite de tamaño, el HMAC, la tabla de bandeja con índice único `(tenantId, session, messageId)` y la excepción de CSRF. Además, no tiene pruebas.

## 🟡 4. Medio: matriz de permisos

- [ ] **Alinear los roles con la matriz y documentarlo.** La matriz usa SA/AD/CO/CL/AU y el código usa `super_admin`/`owner`/`admin`/`agent`/`viewer`.
  - Documentar que AU = `viewer`.
  - CL no existe.
- [ ] **Área del colaborador:** añadir `area` al usuario y filtrar los agentes por área (por ejemplo `catalog/rrhh.ts:15`, `facturas.ts:16`).
- [ ] **Auditor (`viewer`):** debe poder `GET /users` (hoy 403), ver consentimientos y las bajas de su empresa.
  - Quitarle el campo `output` de `AgentRun`, que trae datos personales (`routes/agents.ts:31`).
- [ ] **Colaborador (`agent`):** no debería ver la pestaña «Módulos».
- [ ] **Agente 16 (seguimiento de clientes):** según la matriz es solo para SA, pero lo usan `owner` y `admin` de BVA (`seguimiento.ts:21`).
- [ ] **Endpoints de la matriz que no existen:** `/tenants`, `/roles`, `/subscriptions`, `/platform/notes`, `/tenants/:id/branding` (RF-17), `/pages`, `/files`, `/consents`, `/social-posts` (RF-14, RF-15), `/crm/*`, `/webhooks/n8n`, `/public/legal` y la gestión de bajas para el admin de empresa.
- [ ] **Baja de cuenta (RF-08):** avisar al usuario cuando termina y explicar qué datos se conservan por ley.
- [ ] **Validación de entradas:** sacarla de los controladores a middlewares, como pide el enunciado.

## 🟡 5. Medio: backend

- [ ] **Transacciones y auditoría que faltan:**
  - Crear y revocar tokens y aprobar ejecuciones no queda en la bitácora (`agentTokenController.ts:52,68`, `agentController.ts:164`).
  - `updateTenant` revoca sesiones fuera de la transacción y una por una (`adminTenantController.ts:663`).
  - `createBlock` y `releaseBlock` no usan transacción (`adminSecurityController.ts:507,521`).
  - `createRequest` no usa transacción (`publicController.ts:795`).
- [ ] **Condiciones de carrera:** usar UPDATE condicional o índice único en:
  - `DeletionRequest` pendiente (`tenantPanelController.ts:93`).
  - `blockIp` (`models/security.ts:154`).
  - `approveRun` (`agentController.ts:163`).
  - Tope de 20 tokens (`agentTokenController.ts:41`).
- [ ] **Webhook de n8n:** exigir `N8N_WEBHOOK_SECRET` en producción y firmar `timestamp.body` (`config/env.ts:41`, `utils/automation.ts:16`).
- [ ] **`/health/ready`** con `sequelize.authenticate()` que devuelva 503 si falla. Hoy `/health` no revisa la base (`routes/index.ts:31`).
- [ ] **Límites de peticiones en memoria** (`middlewares/rateLimiters.ts`): pasar a Redis antes de tener varias instancias.
- [ ] **Decidir entre `AiAgent` (`/admin/ai-agents`) y `Agent`.** `webhookUrl` y `credentialRef` no se usan.
- [ ] **Pruebas que faltan:**
  - Contra MySQL real.
  - Concurrencia.
  - `requireRole` y `requireModule`.
  - Tokens de un creador desactivado.
  - Inyección de instrucciones.
  - Firma de n8n.
  - WAHA.
  - Scripts `seed` y `admin`.
  - Cierre limpio del servidor.

## 🟡 6. Medio: frontend

- [ ] **Sesión:**
  - Coordinar la inactividad entre pestañas con `BroadcastChannel` (`useIdleSession.ts:197`).
  - Expirar solo ante 401/403 y no por un error de red (`useIdleSession.ts:206`).
  - Un 401 a mitad de sesión debe llevar a `/ingresar` (`usePanelData.ts:111`).
- [ ] **Pestaña activa del panel en la URL.** Hoy está en `useState`: Atrás saca del panel y no se puede enlazar a una pestaña.
- [ ] **`/admin` con sesión de empresa:** mostrar «sin permiso» en vez de mandar a `/ingresar` en silencio.
- [ ] **Three.js (239 kB gzip) se descarga en todas las páginas** por `SiteBackground` (`PublicLayout.tsx:25`). Montarlo solo en las páginas de marketing y respetar `saveData`.
- [ ] **SEO:**
  - Agregar `robots.txt`, `sitemap.xml`, `og:image`, `twitter:image`, `canonical` y JSON-LD (LocalBusiness).
  - Prerenderizar las rutas públicas para que WhatsApp y Facebook vean el OG.
- [ ] **`public/_redirects`** (`/* /index.html 200`) para que recargar `/panel` no dé 404 en el hosting.
- [ ] **CSP:** `connect-src 'self'` (`public/_headers:4`) bloquearía una API externa.

## 🟡 7. Medio: agentes de IA

- [ ] **Tope acumulado de tokens y costo por ejecución** (`maxTotalTokens` en `RunOptions`, `runner.ts:180`).
- [ ] **Tratar `finish_reason: 'length'`** como respuesta truncada, no como JSON inválido (`llm.ts:426`).
- [ ] **Inyección de segundo orden:**
  - Delimitar los datos de herramientas con `<datos>…</datos>`.
  - Sanear `tenantName` en el prompt de sistema (`runner.ts:38`).
- [ ] **Agentes del catálogo incompletos:**
  - `rag` busca solo en el catálogo y no en documentos (`rag.ts:46`).
  - `rrhh` debería quedar siempre en `revisar` o citar artículos (`rrhh.ts:39`).
  - `facturas` y `multimedia` no manejan imágenes con DeepSeek.
  - `analista` no tiene `finalize`.
- [ ] **No guardar la consulta completa en `agent_runs`** porque trae datos personales (`rrhh.ts:21`, `rag.ts:63`).
- [ ] **Configurar `AGENTS_LLM_API_KEY`** en el `.env`. Sin ella los agentes responden 503.

## ⚪ 8. Bajo: limpieza

- [ ] **`listSessions` filtra después de paginar** (`adminSecurityController.ts:535`).
- [ ] **Consultas en cada petición:** cachear bloqueos y sesiones (`httpSecurity.ts:70`, `verifyToken`).
- [ ] **Purgar sesiones vencidas.** Hoy solo se limpia `login_attempts`.
- [ ] **`TRACKING_SECRET` propio** en vez de derivarlo de `JWT_SECRET` (`utils/trackingCode.ts:16`).
- [ ] **Logs y cierre:** logs estructurados (pino con request-id) y un tiempo límite para el `shutdown` (`server.ts:24`).
- [ ] **No devolver el mensaje crudo de Sequelize** (`adminCampaignController.ts:252`).
- [ ] **MVC:**
  - Sacar el handler inline de `routes/agents.ts:24`.
  - `agentTokenController` no debe importar de otro controlador.
- [ ] **Código muerto:** `User.verifyCredentials` y el `export default verifyToken`.
- [ ] **Textos fuera de `content/es.ts`:**
  - `ErrorBoundary.tsx:47-66`, que además usa `href="/"` en vez de `PATHS.home`.
  - `AdminPage.tsx:72,80`.
  - `SiteFooter.tsx:22,35`.
  - `SiteHeader.tsx:24`.
  - `WhatsAppButton.tsx:27`.
  - `ContactForm.tsx:90`.
  - `usePageMeta.ts:6-7`.
- [ ] **Componentes de más de 150 líneas:** `AdminNewCompany.tsx` (172) y `SiteModuleSections.tsx` (180).
- [ ] **Separar `es.ts` (3080 líneas) por página.** Hoy va entero en el chunk `index`.
- [ ] **Frontend:**
  - `onExpire` se llama cada segundo (`useIdleSession.ts:227`).
  - `patchJson` hace `JSON.parse` sin `try` (`httpClient.ts:111`).
  - La URL de descarga se revoca demasiado pronto (`usePanelData.ts:192`).
- [ ] **Encabezado dentro de `/panel`:** con la sesión iniciada sigue mostrando «Iniciar sesión».
- [ ] **El botón flotante de WhatsApp aparece en el panel privado.**
- [ ] **Formulario de ingreso:** `autocomplete="username"` en el campo de correo, para que Chrome no pegue un correo guardado.
- [ ] **Trato de usted en todo el sitio:** el menú dice «Contáctanos».
- [ ] **Documentación:**
  - El README cita `tokens.css`, `global.css` y `motion.css`, que no existen, y repite la fila `/servicios`.
  - Faltan las URLs de producción.
  - `agents/package.json` dice «nueve agentes».
  - Explicar por qué los agentes viven en `agents/` y no en `services/`.

---

## 💼 9. Negocio: lo que le falta al sitio para vender

- [ ] **Prueba social real:** 2 o 3 casos de éxito con resultados y reseñas de Google. Hoy no hay ninguno.
  - Marcar como «ejemplo» los testimonios ficticios de las plantillas.
- [ ] **Precios claros en el inicio** y una tabla que compare página blanca, modular y a la medida. Hoy el inicio dice «una mensualidad accesible».
- [ ] **Preguntas frecuentes:** plazos, pagos, permanencia, cancelación, dominio y factura electrónica.
- [ ] **Confianza:**
  - Quiénes somos y cédula jurídica.
  - Métodos de pago (SINPE Móvil, tarjeta).
  - La prueba de 14 días destacada en el inicio.
- [ ] **En `/contacto`:** decir qué pasa después y en cuánto tiempo se responde, y poner un enlace visible a WhatsApp.
- [ ] **En `/plataforma`:** aclarar que las cifras son de ejemplo o dar una fecha de lanzamiento.
- [ ] **El modal «¿Primera vez aquí?»** debe salir una sola vez en todo el sitio.
- [ ] **Un agente de IA de BVA funcionando en el propio sitio**, como demostración.
- [ ] **Analítica con consentimiento** (Plausible o GA4) y sumarla a `STORAGE_ITEMS`.
- [ ] **Agendar una llamada** como alternativa al formulario.
- [ ] **Contenido y SEO local:** blog o guías locales y Google Business Profile.
- [ ] **Calculadora de ahorro u horas recuperadas.**

---

## Orden sugerido

1. Arreglos rápidos de riesgo real:
   - WhatsApp y datos legales.
   - El agente `atencion`.
   - Los tokens de agentes con creador inactivo.
   - El slug `bva`.
2. Recuperar contraseña, gestión del equipo y perfil propio.
3. Conectar `/admin` a la API real.
4. Registro con consentimiento y pantalla del tipo de cambio.
5. Un módulo CRM real (clientes o citas) protegido con `requireModule`.
6. Workflows de n8n, migraciones, rama `develop` y despliegue.

## Pendiente de verificar en el navegador

En la revisión, la extensión de Chrome dejó de responder. Falta probar el rol `viewer`, `/admin` con el superadmin de pruebas y la vista móvil del panel.
