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
| `npm run test`    | Corre las pruebas (validación del formulario y botón)     |

## Variables de entorno

Dentro de `bva-frontend/`, copia `.env.example` como `.env` y completa:

| Variable                   | Para qué                                                                                                   |
| -------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `VITE_CONTACT_EMAIL`       | Correo que se muestra en el sitio                                                                          |
| `VITE_CONTACT_WHATSAPP`    | WhatsApp (solo dígitos, con código de país) para el enlace directo                                         |
| `VITE_SITE_URL`            | URL pública del sitio, para enlaces canónicos y Open Graph                                                 |

## Rutas

| Ruta          | Página                                                    |
| ------------- | --------------------------------------------------------- |
| `/`           | Portada con todas las secciones (`/#proceso`, `/#negocios`) |
| `/servicios`  | Detalle de cada servicio y proceso de trabajo             |
| `/plataforma` | Plataforma BVA (CRM)                                      |
| `/servicios`  | Recorrido «Cómo funciona» con efecto scroll y los tres caminos (blanca, modular, a la medida) |
| `/servicios/ejemplos` | Galería de páginas en vivo, con visor y «Usar este ejemplo» (`config/gallery.ts`) |
| `/servicios/agentes` | Agentes de IA: membresía por agente o paquete por sector, uso responsable (`config/agents.ts`) |
| `/servicios/a-la-medida` | «Construyamos su idea»: 5 preguntas, resumen en vivo y sugerencia del camino más simple |
| `/servicios/pagina-blanca`  | Vista previa guiada de la página blanca, con recorrido «¿Cómo funciona?» |
| `/servicios/pagina-modular` | Armado del plan modular, con recorrido y mensualidad en vivo |
| `/contacto`   | Formulario. Si viene de un asistente es una contratación: pide aceptar los términos y entrega un código de seguimiento |
| `/sitio/:slug` | Página pública real de una empresa cliente (datos de la API, sin el encabezado de BVA). Su formulario «¿Le ayudamos?» envía de verdad y la solicitud llega a su `/panel` |
| `/panel` | Panel de la empresa cliente: inicio, solicitudes de sus clientes, módulos y agentes, equipo y «Mis datos y privacidad» (baja de cuenta). Cada rol ve lo suyo |
| `/seguimiento` | Estado de una solicitud con su código y correo            |
| `/terminos`   | Términos y condiciones (Ley 7472, encargo de datos, IA)   |
| `/privacidad` | Política de privacidad (Ley 8968)                         |
| `/cookies`    | Política de cookies con la tabla de lo que se guarda      |

## Estructura

```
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
│   └── cta/        # CtaBanner
├── hooks/          # useInView, useScrolled, useHashScroll, usePageMeta, useActiveStep, usePointerTilt, useContactForm
├── services/       # httpClient.ts (fetch base) y contactService.ts (webhook n8n)
├── utils/          # validateContact.ts, scrollToTarget.ts
├── context/        # MotionContext (preferencia "reducir movimiento")
├── lib/three/      # geometrías del logo para las escenas 3D
├── config/         # site.ts (datos públicos) y navigation.ts (menús)
├── content/        # es.ts: todos los textos del sitio
├── styles/         # tokens.css, global.css, motion.css
└── assets/img/     # imágenes importadas desde el código (public/img para las estáticas)
```

Reglas: los componentes solo muestran; la lógica vive en `hooks/`; toda llamada de red pasa por `services/`; los textos visibles están en `content/es.ts`; las URLs se escriben una sola vez en `routing/paths.ts`.

## Rendimiento

- Cada página se descarga solo al visitarla (`lazyWithRetry` + `Suspense`), con reintento si falla el archivo.
- Three.js y React van en paquetes separados (`vite.config.ts`); las escenas 3D se cargan solo cuando su sección se acerca a la pantalla y se pausan fuera de ella.
- Listas y piezas repetidas usan `memo`; el scroll del encabezado se lee una vez por fotograma.
- Todo el movimiento se apaga si la persona activó "reducir movimiento" en su sistema.

## Antes de publicar

- [ ] Configurar `VITE_CONTACT_EMAIL`, `VITE_CONTACT_WHATSAPP` y `VITE_SITE_URL`
- [ ] Completar los datos entre corchetes de `src/config/legal.ts` (razón social, cédula, dirección, hosting) y pedir a un abogado que revise `/terminos`, `/privacidad` y `/cookies`. Al cambiar un documento, subir su versión en ese archivo
- [ ] Si se agrega analítica o publicidad, pedir consentimiento antes de activarla y sumarla a `STORAGE_ITEMS`
- [ ] El formulario envía a la API (`/api/requests`). El aviso a n8n lo hace el backend, firmado (`N8N_WEBHOOK_URL` y `N8N_WEBHOOK_SECRET`)
- [ ] Ajustar `connect-src` en `public/_headers` si la API no se sirve en el mismo dominio
- [ ] Probar en un celular de gama media
