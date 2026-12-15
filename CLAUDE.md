# BVA Business Solutions · monorepo

Dos proyectos independientes en esta carpeta. Textos en español.

- `bva-frontend/`: sitio web. Angular 22 (componentes standalone, signals, OnPush, sin zone.js) + TypeScript + Angular Router + Three.js + Tailwind CSS v4.
- `bva-backend/`: API Node + Express + MySQL (JWT, bcrypt), arquitectura MVC en TypeScript.
- `agents/`: paquete `bva-agents` con los 16 agentes de IA que usa el backend (en producción, Gemini por su modo compatible con OpenAI; el código trae DeepSeek como valor por defecto). No accede a la base de datos: recibe un puerto de datos filtrado por tenant. Ver `agents/README.md`.

Todo el código es TypeScript (frontend con Angular, backend sin JS) y los estilos son solo Tailwind. No se añade JavaScript ni CSS propio.

## Frontend: estructura (no cambiarla sin preguntar)

- `src/app/` arranque, providers y `app.routes.ts` · `src/routing/` `paths.ts` (única fuente de URLs) y `load-with-retry.ts`
- `src/pages/` una página por ruta · `src/components/<sección>/` componentes pequeños por sección
- `src/components/ui/` piezas reutilizables · `src/components/three/` escenas 3D con carga diferida
- `src/hooks/` lógica y estado (funciones `useX` que se llaman en un contexto de inyección y devuelven signals) · `src/services/` toda llamada de red · `src/utils/` funciones puras
- `src/content/es.ts` todos los textos visibles · `src/config/` datos del sitio y menús
- `src/styles.css` tema Tailwind (`@theme`): colores, tipografía, espaciado, movimiento
- `public/` imágenes y videos estáticos · `build/` datos reales, variables `VITE_*` (`genEnv.ts`), SEO por ruta y CSP (`postbuild.ts`)

## Frontend: reglas

- Todo estilo va en Tailwind (clases en la plantilla o `@utility` en `styles.css`). No hay CSS Modules ni CSS nuevo por componente.
- Componentes solo muestran; la lógica va en un hook. Menos de ~150 líneas por componente.
- Nada de `fetch` en componentes: usar `services/`.
- Nunca poner secretos en variables `VITE_*`.
- Producción sin `console.*` ni rutas legibles (`build/obfuscate.ts`). Lo importado por `lib/three/` (p. ej. `Stage`) se carga con `import()`, nunca con import estático.
- Three.js debe quedar fuera de la carga inicial: solo se importa con `import()` desde las escenas de `components/three/`.
- Las rutas públicas se prerenderizan (SSR en el build) con hidratación incremental. En el servidor no hay `window`/`document`: usar `IS_BROWSER` (`utils/browser.ts`) o `inject(DOCUMENT)`, y no pedir datos a la API.
- Una ruta nueva que no se prerenderiza (`RenderMode.Client`) va también en `public/_redirects` (destino `/index.csr`, sin `.html`). Nunca una regla general `/*`: en Cloudflare Pages las reglas van antes que los archivos.
- Secciones bajo el primer pantallazo: `@defer (on viewport; hydrate on viewport) { <div>…</div> } @placeholder { <bva-skeleton …/> }` (el `<div>` da caja al observador; el esqueleto lleva la forma y el id de ancla de la sección).
- Marca: #0A0A0B, #2F5BFF, #F4F4F5; fuentes Sora (títulos) e Inter (texto). Los tokens viven en `@theme` de `styles.css`.
- Componentes standalone con `ChangeDetectionStrategy.OnPush`, selector `bva-*` y archivo en kebab-case (`site-header.ts`); hooks y utilidades en camelCase `.ts`. Plantillas en línea, con `@if/@for/@switch`, `input()`/`output()`.
- Los hooks que reciben datos de un componente toman funciones (`() => this.x()`), porque las entradas aún no existen al crearse el componente: no las lean al construir.

## Backend: reglas

- Código en `.ts` (ESM, imports con extensión `.js` como exige NodeNext). `npm run dev` usa tsx; `npm run build` compila a `dist/`.
- ORM: todo acceso a datos con Sequelize (`src/models/`). Prohibido escribir SQL a mano (`sequelize.query`, `execute`). El esquema se define solo en los modelos.
- Mantener MVC: `src/routes/` → `src/controllers/` → `src/models/`; middlewares y utilidades aparte.
- Pruebas con `node --test` dentro de `bva-backend/`.
- Sesiones: solo `completeLogin` (`utils/loginFlow.ts`) abre una sesión. La contraseña sola nunca abre la del super administrador: pasa por `services/adminMfa.ts` (app autenticadora obligatoria). Única excepción: en la computadora de desarrollo, con `DEV_SKIP_ADMIN_MFA=true` (`utils/devAdminLogin.ts`: exige que no sea producción y una base local; en producción el servidor no arranca con esa variable). Todo ingreso nuevo (otra ruta, otro método) debe validar con `verifyCredentials` y terminar en `completeLogin`; no llame a `startSession` directo.
- Si agrega una ruta de ingreso previa a la sesión bajo `/admin/`, inclúyala en `PRE_SESSION_ADMIN` (`middlewares/httpSecurity.ts`) para que una IP bloqueada tampoco pueda usarla.

## Comandos

Frontend (dentro de `bva-frontend/`): `npm run dev` · `npm run lint` · `npm test` · `npm run build` · `npm run typecheck` (genera `env.generated.ts` y luego `ng build` + `build/postbuild.ts`).
Backend (dentro de `bva-backend/`): `npm run dev` · `npm run typecheck` · `npm test` · `npm run build`.

Verificar lint, pruebas y build antes de dar algo por terminado.

## No leer

- No leer otros proyectos de la carpeta `BACKEND` ni de `Documentos`.
