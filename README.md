# BVA Business Solutions

Tres proyectos, todos en TypeScript:

- [`bva-frontend/`](bva-frontend): sitio web (Angular, Tailwind CSS). Lo descrito abajo.
- [`bva-backend/`](bva-backend): API Node + Express + MySQL con MVC. Ver su README.
- [`agents/`](agents): motor y catálogo de agentes de IA que usa el backend. Ver su README.

Los agentes viven en `agents/` (paquete aparte, no en `bva-backend/src/services/`) porque no dependen de Express ni de la base de datos: reciben un puerto de datos filtrado por empresa y se prueban solos.

**En línea:** sitio https://bvabusinessolution.com · API https://api.bvabusinessolution.com/api (Cloudflare Pages + VPS Contabo; ver [guía de puesta en marcha](docs/guia-contabo-cloudflare.md)).

Documentos: [roles y permisos](docs/roles_y_permisos.md) · [despliegue](docs/despliegue.md) · [automatizaciones](docs/automatizaciones.md) · [pagos (ONVO y PayPal)](docs/pagos.md) · [WhatsApp con WAHA](docs/whatsapp-waha.md) · [pendientes](docs/auditoria/Pendientes_revision_2026-11-30.md) · [pendientes fuera del código](docs/tareas/cierre-pendientes-externos.md).

## Arranque local

1. MySQL 8 con una base vacía y un usuario propio.
2. `bva-backend`: copie `.env.example` como `.env`, `npm install` y `npm run dev` (compila `agents/`).
   - En desarrollo la API aplica las **migraciones** al arrancar y crea las tablas que falten.
   - En producción no altera la base: haga un respaldo y ejecute `node dist/scripts/migrate.js` antes de arrancar; si faltan migraciones, no levanta.
3. `bva-frontend`: `npm install` y `npm run dev`.

Datos de prueba (empresa de plataforma BVA, tres empresas, licencias y ejemplos de cada módulo; se puede repetir sin duplicar): `SEED_PASSWORD` y `npm run seed` en `bva-backend`. Licencias de agentes: `npm run agents:license -- <empresa> <agente|todos>`.

### Variables del backend

| Variable | Para qué |
| --- | --- |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | MySQL |
| `JWT_SECRET` | **Obligatoria.** Firma de las sesiones (32+ caracteres) |
| `TRACKING_SECRET` | **Obligatoria en producción.** Códigos de seguimiento |
| `CORS_ORIGIN`, `TRUST_PROXY` | Orígenes permitidos y saltos de proxy |
| `AGENTS_LLM_API_KEY` (y `AGENTS_LLM_*`) | Proveedor de IA; sin llave los agentes responden 503 |
| `BVA_PLATFORM_TENANT_SLUG` | Empresa que se marca como plataforma (`bva`) |
| `SMTP_*`, `MAIL_FROM`, `APP_URL` | Correo |
| `N8N_WEBHOOK_URL`, `N8N_WEBHOOK_SECRET` | Avisos firmados a n8n |
| `WAHA_WEBHOOK_SECRET`, `WAHA_SESSIONS`, `WAHA_BASE_URL`, `WAHA_API_KEY` | WhatsApp; sin secreto queda apagado |
| `FILES_DIR` | Carpeta de archivos subidos (persistente y fuera del sitio web) |
| `PAYMENTS_PROVIDER`, `ONVO_*` | Cobro con tarjeta por ONVO Pay |
| `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_WEBHOOK_ID`, `PAYPAL_MODE` | PayPal (opcional, se suma a ONVO): agentes y plan, en dólares al tipo de cambio `AGENTS_CRC_PER_USD`. Las tres llaves van juntas; `PAYPAL_MODE` es `sandbox` o `live` |

El detalle de todas está en [`bva-backend/.env.example`](bva-backend/.env.example).

### API: rutas principales

| Rutas (bajo `/api`) | Acceso |
| --- | --- |
| `/tenants/register`, `/auth/*`, `/requests`, `/public/legal/:documento` | Públicas o ingreso |
| `/tenant/*`, `/users`, `/roles`, `/consents`, `/subscriptions`, `/social-posts`, `/files` | Usuario de empresa, según rol y módulo |
| `/crm/*`, `/agenda/*`, `/tourism/*`, `/commerce/*`, `/receivables`, `/logistics/*` | Usuario de empresa con el módulo activo |
| `/agents`, `/agent-runs`, `/agent-tokens` | Sesión o token de agente |
| `/admin/*`, `/platform/*` | Super administrador |
| `/webhooks/waha` | WAHA (firma HMAC) |

La tabla completa está en [`bva-backend/README.md`](bva-backend/README.md).

## Frontend

Página de presentación de BVA Business Solutions: páginas web, automatización e inteligencia artificial para pymes y empresarios de Costa Rica.

Hecha con Angular 22 (componentes standalone y signals), TypeScript y Tailwind CSS v4, con escenas 3D (Three.js) en la portada, el proceso de trabajo y el contacto, y una vista 3D de la plataforma hecha con CSS.

## Requisitos

- Node.js 20 LTS o superior
- npm 10 o superior

## Cómo correrlo en local

```bash
cd bva-frontend
npm install
npm run dev
```

Se abre en `http://localhost:4200`.

## Scripts

| Comando           | Qué hace                                                  |
| ----------------- | --------------------------------------------------------- |
| `npm run dev`     | Servidor de desarrollo con recarga automática (genera antes `src/config/env.generated.ts`) |
| `npm run build`   | Genera la versión de producción en `dist/` (verifica los datos reales, compila y crea el HTML por ruta, `sitemap.xml` y `robots.txt`) |
| `npm run preview` | Sirve la versión de producción para revisarla antes de publicar |
| `npm run typecheck` | Revisa los tipos del código y de las pruebas             |
| `npm run lint`    | Revisa el código con ESLint                               |
| `npm run format`  | Ordena el formato con Prettier                            |
| `npm run test`    | Corre las pruebas (utilidades, hooks, componentes y build) |

## Variables de entorno

Dentro de `bva-frontend/`, copia `.env.example` como `.env` y completa:

| Variable                   | Para qué                                                                                                   |
| -------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `VITE_CONTACT_EMAIL`       | Correo que se muestra en el sitio                                                                          |
| `VITE_CONTACT_WHATSAPP`    | **Obligatoria en producción.** WhatsApp (solo dígitos, con código de país). Vacío = sin botón ni enlaces   |
| `VITE_SITE_URL`            | **Obligatoria en producción.** URL pública sin barra final: canónicas, Open Graph, `sitemap.xml`, `robots.txt` |
| `VITE_LEGAL_COMPANY`       | **Obligatoria en producción.** Razón social (o nombre de la persona física titular)                        |
| `VITE_LEGAL_ID`            | **Obligatoria en producción.** Cédula jurídica o física                                                    |
| `VITE_LEGAL_ADDRESS`       | **Obligatoria en producción.** Domicilio                                                                   |
| `VITE_LEGAL_HOSTING`       | **Obligatoria en producción.** Proveedor de hosting y país de la API y la base de datos                    |
| `VITE_BOOKING_URL`         | Enlace `https` para «Agendar una llamada». Vacío = no se muestra                                           |
| `VITE_ANALYTICS_PROVIDER`  | `plausible` o `ga4`. Vacío = sin analítica ni petición de consentimiento                                   |
| `VITE_ANALYTICS_ID`        | Dominio en Plausible o ID de medición de GA4                                                               |
| `VITE_API_URL`             | API de BVA. Vacío = `http://localhost:4000/api` en desarrollo y `/api` en producción                       |
| `VITE_TENANT_API_URL`, `VITE_TENANT_SLUG` | Marca de cada cliente (opcional)                                                            |
| `VITE_HERO_VIDEO_URL`, `VITE_HERO_VIDEO_POSTER` | Video de la portada (opcional)                                                        |

Ninguna es secreta: todas llegan al navegador.

### Datos reales y producción

`npm run build` revisa WhatsApp, URL del sitio y datos legales (`build/envCheck.ts`). Si faltan, avisa;
si `VITE_SITE_URL` es un dominio público con `https`, **el build falla**. `BVA_STRICT_ENV=1` fuerza el fallo
(úselo en el despliegue, así falla aunque falte también la URL) y `BVA_STRICT_ENV=0` lo apaga para pruebas.

## SEO, prerender e hidratación

Las rutas públicas (y `/registro`) se **prerenderizan** en el build con `@angular/ssr` (`outputMode: 'static'`,
`src/app/app.routes.server.ts`): cada una sale como HTML completo, sin servidor Node. Las privadas (panel,
admin, sitios de clientes) se dibujan en el navegador desde `index.csr.html`.

- En el servidor no hay `window` ni `document`: use `IS_BROWSER` (`utils/browser.ts`) o `inject(DOCUMENT)`.
  Los datos de la API se piden solo en el navegador; el HTML sale en estado «cargando».
- Hidratación incremental (`withIncrementalHydration`): cada sección bajo el primer pantallazo va en
  `@defer (on viewport; hydrate on viewport)`. El HTML ya trae el contenido; su código baja y se hidrata al
  llegar con el scroll. Al navegar dentro del sitio se ve su `@placeholder`, el esqueleto `bva-skeleton`
  (`components/ui/skeleton.ts`) con la forma de la sección y el mismo id de ancla.
- El contenido del `@defer` va envuelto en un `<div>`: los hosts con `display: contents` no tienen caja y
  el observador de viewport nunca los vería.

`build/postbuild.ts`, que corre después de `ng build`:

- aplica a cada ruta pública su título, descripción, canónica y Open Graph;
- agrega el JSON-LD `Organization`/`LocalBusiness` (el `FAQPage` lo agrega la portada al cargar);
- escribe `robots.txt` y, si hay `VITE_SITE_URL`, `sitemap.xml`;
- amplía la CSP de `_headers` con el origen de la API y de la analítica, y con el hash de cada script en
  línea de Angular (reproducción de eventos); para nginx deja la misma CSP en `dist/_csp.nginx`.

Luego `build/obfuscate.ts`:

- quita **todos** los `console.*` (la consola del navegador queda en silencio en producción);
- ofusca el código de la app (Three.js queda fuera, ya va minificado y es una librería pública);
- guarda las cadenas en un arreglo en base64. Las rutas (`/…`, `?…`, `http…`) van siempre ahí, así ninguna
  ruta de la API se lee ni se encuentra buscando `/api/` en el código. Una primera pasada convierte las
  plantillas `${API_URL}/ruta` en cadenas sueltas para que también queden cubiertas.

No hay sourcemaps en producción. Ofuscar solo dificulta leer el código: la pestaña Red del navegador
siempre mostrará a qué URL se llama, así que nada secreto debe vivir en el frontend. Los permisos y
los datos sensibles se validan en el backend.

Panel y admin: cada pestaña va en su propio `@defer (on immediate)` y baja su código solo al abrirla.
El recorrido guiado baja al iniciarlo (`@defer (when …)`).

Cabeceras (`public/_headers` y `deploy/nginx.conf`):
- CSP con hashes;
- `X-Frame-Options: DENY`, `nosniff`, HSTS;
- `Cross-Origin-Opener-Policy` y `Cross-Origin-Resource-Policy: same-origin`;
- `Permissions-Policy` restrictiva;
- nginx oculta el `X-Powered-By` de la API.

`npm run preview` sirve `dist/` en `http://localhost:4173` con las cabeceras de `_headers` (CSP incluida) y,
como el nginx de producción, reenvía `/api/` a la API (`BVA_API`, por omisión `http://localhost:4000`).
Así se prueba el build como quedará publicado. Para que la API local lo acepte, arránquela con
`CORS_ORIGIN="http://localhost:5173,http://localhost:4173"`. `npm run dev` usa el puerto 5173, como antes.

La imagen para compartir es `public/og-image.jpg` (1200×630). Cloudflare Pages aplica `public/_redirects`
**antes** que los archivos, así que no hay una regla general `/*`: solo las rutas que se dibujan en el navegador
(panel, admin, ingreso, seguimiento, sitios de clientes) van a `/index.csr`, sin `.html`, porque Cloudflare
redirige `/index.csr.html` a `/index.csr` y una regla general haría un bucle. Las demás rutas sin archivo
reciben `404.html` (la misma plantilla, con estado 404). **Al agregar una ruta que no se prerenderiza, súmela
a `public/_redirects`.** `npm run preview` imita este comportamiento de Cloudflare.

## Rutas

| Ruta          | Página                                                    |
| ------------- | --------------------------------------------------------- |
| `/`           | Portada: servicios, precios comparados, confianza, proceso, preguntas frecuentes y contacto |
| `/servicios`  | Recorrido «Cómo funciona» con efecto scroll, detalle de cada servicio y los tres caminos (blanca, modular, a la medida) |
| `/plataforma` | Plataforma BVA (CRM), con cifras de ejemplo               |
| `/ingresar`   | Inicio de sesión: contraseña, «Continuar con Google» (código por correo) y, para el equipo de BVA, segundo factor con app autenticadora |
| `/registro`   | Alta de una empresa en prueba, con aceptación de términos y privacidad |
| `/recuperar` · `/restablecer` | Recuperación de contraseña                 |
| `/admin`      | Panel de super administrador. Cada sección tiene su propia dirección (`/admin/empresas/7`, `/admin/pagos?filtro=pending`). Ver «Panel de administración» al final |
| `/servicios/ejemplos` | Galería de páginas en vivo, con visor y «Usar este ejemplo» (`config/gallery.ts`) |
| `/servicios/agentes` | Agentes de IA: membresía por agente o paquete por sector, uso responsable (`config/agents.ts`) |
| `/servicios/a-la-medida` | «Construyamos su idea»: 5 preguntas, resumen en vivo y sugerencia del camino más simple |
| `/servicios/pagina-blanca`  | Vista previa guiada de la página blanca, con recorrido «¿Cómo funciona?» |
| `/servicios/pagina-modular` | Armado del plan modular, con recorrido y mensualidad en vivo |
| `/contacto`   | Formulario. Si viene de un asistente es una contratación: pide aceptar los términos y entrega un código de seguimiento |
| `/sitio/:slug` | Página pública real de una empresa cliente (datos de la API, sin el encabezado de BVA). Su formulario «¿Le ayudamos?» envía de verdad y la solicitud llega a su `/panel` |
| `/panel` | Panel de la empresa cliente: inicio (con «Primeros pasos» y gráficos del negocio), solicitudes, módulos operativos (incluidas redes sociales), agentes, soporte, equipo, marca, perfil y «Mis datos y privacidad». Cada rol ve lo suyo. La pestaña va en la URL (`?tab=`) |
| `/seguimiento` | Estado de una solicitud con su código y correo            |
| `/terminos`   | Términos y condiciones (Ley 7472, encargo de datos, IA)   |
| `/privacidad` | Política de privacidad (Ley 8968)                         |
| `/cookies`    | Política de cookies con la tabla de lo que se guarda      |

## Estructura

```
build/              # genEnv (variables VITE_*), checkEnv (datos reales) y postbuild (SEO por ruta, sitemap, CSP)
src/
├── app/            # app.ts (raíz con pantalla de error y carga), app.config.ts y app.routes.ts (rutas con carga diferida)
├── routing/        # paths.ts y load-with-retry.ts
├── pages/          # una página por ruta (home-page, services-page, …)
├── components/
│   ├── layout/     # public-layout, site-header, nav-links, menu-toggle, site-footer, page-hero
│   ├── ui/         # button, section-heading, field, text-input, text-area, checkbox, status-message, page-loader, reveal
│   ├── brand/      # logo (SVG) y brand-link
│   ├── three/      # lazy-scene y escenas 3D con carga diferida
│   ├── hero/       # portada
│   ├── services/   # ServicesSection, ServiceList, ServiceItem
│   ├── process/    # ProcessSection, ProcessSteps, ProcessStep
│   ├── platform/   # PlatformSection, PlatformMock, MockWindow, MockSidebar, MockBoard, MockChip, FeatureList
│   ├── industries/ # IndustriesSection, IndustryCard
│   ├── contact/    # ContactSection, ContactForm, ContactDirect
│   ├── cta/        # CtaBanner
│   └── …           # una carpeta por sección (pricing, trust, faq, stories, panel, admin…)
├── hooks/          # lógica y estado: funciones useX que devuelven signals (usePageMeta, useIdleSession, useContactForm…)
├── services/       # toda llamada de red (httpClient.ts, servicios por área, analytics)
├── utils/          # funciones puras (seo, sesión, precios, validaciones)
├── context/        # motion (preferencia "reducir movimiento") y theme
├── lib/three/      # geometrías del logo para las escenas 3D
├── config/         # datos del sitio, rutas, precios, datos legales, casos de éxito
├── content/        # es.ts: todos los textos del sitio
├── styles.css      # Tailwind y tema (@theme)
└── assets/img/     # imágenes importadas desde el código (public/img para las estáticas)
```

Reglas: los componentes solo muestran; la lógica vive en `hooks/`; toda llamada de red pasa por `services/`; los textos visibles están en `content/es.ts`; las URLs se escriben una sola vez en `routing/paths.ts`.

## Rendimiento

- Cada página se descarga solo al visitarla (`loadComponent` con `load-with-retry`), con reintento si falla el archivo.
- Three.js va en un paquete aparte; las escenas 3D se cargan solo cuando su sección se acerca a la pantalla y se pausan fuera de ella.
- Todos los componentes son `OnPush` y la app corre sin zone.js; el scroll del encabezado se lee una vez por fotograma.
- Todo el movimiento se apaga si la persona activó "reducir movimiento" en su sistema.

## Antes de publicar

- [ ] Configurar las variables obligatorias (WhatsApp, URL y datos legales) y compilar con `BVA_STRICT_ENV=1`
- [ ] Pedir a un abogado que revise `/terminos`, `/privacidad` y `/cookies`. Al cambiar un documento, subir su versión en `src/config/legal.ts`
- [ ] Confirmar lo que promete la portada (formas de pago, plazos, preguntas frecuentes) en `content/es.ts`
- [ ] Si se activa la analítica, declarar al proveedor en la política de privacidad
- [ ] Agregar casos de éxito reales y autorizados en `src/config/successStories.ts` (vacío = la sección no se muestra)
- [ ] El formulario envía a la API (`/api/requests`). El aviso a n8n lo hace el backend, firmado (`N8N_WEBHOOK_URL` y `N8N_WEBHOOK_SECRET`)
- [ ] Probar en un celular de gama media

## Panel de administración

El super administrador entra por `/ingresar`, siempre con la app autenticadora. El menú lateral agrupa las secciones y se puede plegar; en el celular se abre como un menú. `Ctrl K` abre la búsqueda general de empresas, personas, pagos y solicitudes.

Cada sección tiene su propia dirección: se puede recargar, usar «atrás» y compartir el enlace. Los filtros van en `?filtro=` y una empresa abierta en `/admin/empresas/<id>`.

| Grupo | Sección | Dirección | Qué hace |
| --- | --- | --- | --- |
| Inicio | Resumen | `/admin` | Bienvenida, lo que necesita atención, dinero del mes, métricas (visitas, suscripciones, uso de IA) y actividad reciente |
| Clientes | Empresas | `/admin/empresas` | Filtros por estado, rubro, plan y cobro; orden por columna; acciones en grupo (suspender, reactivar, escribir); exportar a CSV. La ficha abre en «Resumen» con uso, usuarios, cobros y bitácora, y tiene sus datos legales |
| Clientes | Solicitudes · Seguimiento · Bajas | `/admin/solicitudes` · `/admin/seguimiento` · `/admin/bajas` | Contactos y compras, conversación con el cliente y bajas de cuenta |
| Clientes | Soporte | `/admin/soporte` | Tickets de las empresas: filtros, responsable, prioridad, respuesta o nota interna |
| Clientes | Correos | `/admin/correos` | Correo a todas las empresas o a un filtro, con vista previa y confirmación |
| Dinero | Suscripciones · Pagos · Ingresos · Finanzas · Facturas | `/admin/suscripciones` … `/admin/finanzas` | Cobros, pagos por revisar, ingresos por mes y por moneda, y facturas recibidas por n8n |
| Agentes | Venta de agentes · Bitácora de agentes · Agente 16 | `/admin/venta-de-agentes` … | Licencias, pedidos, cuotas y ejecuciones de los agentes de IA |
| Gestión | Promociones · Seguridad · Bitácora · Consentimientos · Textos legales | `/admin/promociones` … | Campañas, bloqueos y sesiones, movimientos, consentimientos y versiones legales |
| Ajustes | Equipo · Sistema · Configuración · Decoración | `/admin/equipo` … | Cuentas del equipo de BVA y su rol, estado del servidor y prueba de correo, precios y datos de soporte, decoración de temporada |

Las direcciones salen de `ADMIN_SECTIONS` en `bva-frontend/src/routing/paths.ts`. `public/_redirects` ya envía `/admin/*` a la app.

### Soporte para las empresas

Cada empresa abre tickets desde la pestaña **Soporte** de su panel (o con el botón del inicio). Los ve en una lista, conversa con BVA en el mismo ticket y recibe la respuesta por correo. Del lado de BVA llegan a `/admin/soporte`. Rutas: `/api/tenant/support/tickets` (empresa) y `/api/admin/support/tickets` (super administrador).

### Pagos con PayPal

Las empresas pueden pagar con PayPal los **agentes de IA** (tienda de agentes del panel) y el **plan de la plataforma**. Los precios están en colones y PayPal cobra en dólares, con el tipo de cambio de `AGENTS_CRC_PER_USD`. Se activa al poner las tres llaves `PAYPAL_*` en `bva-backend/.env` (nunca en `VITE_*`). El webhook apunta a `https://<api>/api/webhooks/payments/paypal`. Detalles y pruebas en [pagos](docs/pagos.md).

### Primeros pasos del cliente

El inicio del panel muestra una lista corta para una empresa nueva: logo y colores, módulos, invitar al equipo, completar el perfil y ver su página publicada. Lo que se puede comprobar con los datos se marca solo; lo demás, al abrirlo. La lista se puede ocultar y el navegador lo recuerda.
