# BVA Business Solutions

Tres proyectos, todos en TypeScript:

- [`bva-frontend/`](bva-frontend): sitio web (React, Vite, Tailwind CSS). Lo descrito abajo.
- [`bva-backend/`](bva-backend): API Node + Express + MySQL con MVC. Ver su README.
- [`agents/`](agents): motor y catálogo de agentes de IA que usa el backend. Ver su README.

Arranque local: MySQL, después `bva-backend` (`npm run dev`, que también compila `agents/`) y por último `bva-frontend`.
Datos de prueba: `npm run seed` en `bva-backend`. Licencias de agentes: `npm run agents:license -- <empresa> <agente|todos>`.

## Frontend

Página de presentación de BVA Business Solutions: páginas web, automatización e inteligencia artificial para pymes y empresarios de Costa Rica.

Hecha con React 18, TypeScript, Vite 7, React Router 7 y Tailwind CSS v4, con escenas 3D (Three.js + React Three Fiber) en la portada, el proceso de trabajo y el contacto, y una vista 3D de la plataforma hecha con CSS.

## Requisitos

- Node.js 20 LTS o superior
- npm 10 o superior

## Cómo correrlo en local

```bash
cd bva-frontend
npm install
npm run dev
```

Se abre en `http://localhost:5173`.

## Scripts

| Comando           | Qué hace                                                  |
| ----------------- | --------------------------------------------------------- |
| `npm run dev`     | Servidor de desarrollo con recarga automática             |
| `npm run build`   | Genera la versión de producción en `dist/`                |
| `npm run preview` | Sirve `dist/` para revisarla antes de publicar            |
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

## SEO

El plugin `build/sitePlugin.ts`, sin dependencias extra, hace en cada build:

- un `index.html` por ruta pública (`config/routes.ts`) con su título, descripción, canónica y Open Graph,
  para que WhatsApp, Facebook y los buscadores los vean sin ejecutar JavaScript. No es SSR: el contenido
  de la página se sigue dibujando en el navegador;
- el JSON-LD `Organization`/`LocalBusiness` en el HTML (el `FAQPage` lo agrega la portada al cargar);
- `robots.txt` y, si hay `VITE_SITE_URL`, `sitemap.xml`;
- amplía la CSP de `_headers` con el origen de la API y de la analítica configurados.

La imagen para compartir es `public/og-image.jpg` (1200×630). `public/_redirects` sirve `index.html` en las
rutas sin archivo propio, así recargar `/panel` no da 404.

## Rutas

| Ruta          | Página                                                    |
| ------------- | --------------------------------------------------------- |
| `/`           | Portada: servicios, precios comparados, confianza, proceso, preguntas frecuentes y contacto |
| `/servicios`  | Recorrido «Cómo funciona» con efecto scroll, detalle de cada servicio y los tres caminos (blanca, modular, a la medida) |
| `/plataforma` | Plataforma BVA (CRM), con cifras de ejemplo               |
| `/ingresar`   | Inicio de sesión                                          |
| `/admin`      | Panel de super administrador                              |
| `/servicios/ejemplos` | Galería de páginas en vivo, con visor y «Usar este ejemplo» (`config/gallery.ts`) |
| `/servicios/agentes` | Agentes de IA: membresía por agente o paquete por sector, uso responsable (`config/agents.ts`) |
| `/servicios/a-la-medida` | «Construyamos su idea»: 5 preguntas, resumen en vivo y sugerencia del camino más simple |
| `/servicios/pagina-blanca`  | Vista previa guiada de la página blanca, con recorrido «¿Cómo funciona?» |
| `/servicios/pagina-modular` | Armado del plan modular, con recorrido y mensualidad en vivo |
| `/contacto`   | Formulario. Si viene de un asistente es una contratación: pide aceptar los términos y entrega un código de seguimiento |
| `/panel` | Panel de la empresa cliente: inicio, solicitudes de sus clientes, módulos y agentes, equipo y «Mis datos y privacidad» (baja de cuenta). Cada rol ve lo suyo. La pestaña va en la URL (`?tab=`) |
| `/seguimiento` | Estado de una solicitud con su código y correo            |
| `/terminos`   | Términos y condiciones (Ley 7472, encargo de datos, IA)   |
| `/privacidad` | Política de privacidad (Ley 8968)                         |
| `/cookies`    | Política de cookies con la tabla de lo que se guarda      |

## Estructura

```
build/              # plugin de Vite del sitio: datos reales, SEO y CSP
src/
├── app/            # App.tsx (Suspense + ErrorBoundary) y providers.tsx (Router, movimiento)
├── routing/        # AppRouter (rutas con carga diferida), paths.ts, lazyWithRetry
├── pages/          # una página por ruta (HomePage, ServicesPage, …)
├── components/
│   ├── layout/     # PublicLayout, SiteHeader, NavLinks, MenuToggle, SiteFooter, PageHero, ErrorBoundary
│   ├── ui/         # Button, SectionHeading, Field, TextInput, TextArea, Checkbox, StatusMessage, PageLoader, Reveal, PlayMarker
│   ├── brand/      # Logo (SVG) y BrandLink
│   ├── three/      # LazyScene, SceneErrorBoundary y scenes/ (LogoScene, FlowScene, PlayFieldScene)
│   ├── hero/       # portada
│   ├── services/   # ServicesSection, ServiceList, ServiceItem
│   ├── process/    # ProcessSection, ProcessSteps, ProcessStep
│   ├── platform/   # PlatformSection, PlatformMock, MockWindow, MockSidebar, MockBoard, MockChip, FeatureList
│   ├── industries/ # IndustriesSection, IndustryCard
│   ├── contact/    # ContactSection, ContactForm, ContactDirect
│   ├── cta/        # CtaBanner
│   └── …           # una carpeta por sección (pricing, trust, faq, stories, panel, admin…)
├── hooks/          # lógica y estado (usePageMeta, useIdleSession, useContactForm…)
├── services/       # toda llamada de red (httpClient.ts, servicios por área, analytics)
├── utils/          # funciones puras (seo, sesión, precios, validaciones)
├── context/        # MotionContext (preferencia "reducir movimiento") y ThemeContext
├── lib/three/      # geometrías del logo para las escenas 3D
├── config/         # datos del sitio, rutas, precios, datos legales, casos de éxito
├── content/        # es.ts: todos los textos del sitio
├── styles/         # index.css: Tailwind y tema (@theme)
└── assets/img/     # imágenes importadas desde el código (public/img para las estáticas)
```

Reglas: los componentes solo muestran; la lógica vive en `hooks/`; toda llamada de red pasa por `services/`; los textos visibles están en `content/es.ts`; las URLs se escriben una sola vez en `routing/paths.ts`.

## Rendimiento

- Cada página se descarga solo al visitarla (`lazyWithRetry` + `Suspense`), con reintento si falla el archivo.
- Three.js y React van en paquetes separados (`vite.config.ts`); las escenas 3D se cargan solo cuando su sección se acerca a la pantalla y se pausan fuera de ella.
- Listas y piezas repetidas usan `memo`; el scroll del encabezado se lee una vez por fotograma.
- Todo el movimiento se apaga si la persona activó "reducir movimiento" en su sistema.

## Antes de publicar

- [ ] Configurar las variables obligatorias (WhatsApp, URL y datos legales) y compilar con `BVA_STRICT_ENV=1`
- [ ] Pedir a un abogado que revise `/terminos`, `/privacidad` y `/cookies`. Al cambiar un documento, subir su versión en `src/config/legal.ts`
- [ ] Confirmar lo que promete la portada (formas de pago, plazos, preguntas frecuentes) en `content/es.ts`
- [ ] Si se activa la analítica, declarar al proveedor en la política de privacidad
- [ ] Agregar casos de éxito reales y autorizados en `src/config/successStories.ts` (vacío = la sección no se muestra)
- [ ] El formulario envía a la API (`/api/requests`). El aviso a n8n lo hace el backend, firmado (`N8N_WEBHOOK_URL` y `N8N_WEBHOOK_SECRET`)
- [ ] Probar en un celular de gama media
