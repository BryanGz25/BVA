# BVA Business Solutions · monorepo

Dos proyectos independientes en esta carpeta. Textos en español.

- `bva-frontend/`: sitio web. React 18 + TypeScript + Vite 7 + React Router 7 + Three.js + Tailwind CSS v4.
- `bva-backend/`: API Node + Express + MySQL (JWT, bcrypt), arquitectura MVC en TypeScript.
- `agents/`: paquete `bva-agents` con los 16 agentes de IA (DeepSeek por defecto) que usa el backend. No accede a la base de datos: recibe un puerto de datos filtrado por tenant. Ver `agents/README.md`.

Todo el código es TypeScript (frontend con React/TSX, backend sin JS) y los estilos son solo Tailwind. No se añade JavaScript, JSX ni CSS propio.

## Frontend: estructura (no cambiarla sin preguntar)

- `src/app/` arranque y providers · `src/routing/` rutas, `paths.ts` (única fuente de URLs), `lazyWithRetry`
- `src/pages/` una página por ruta · `src/components/<sección>/` componentes pequeños por sección
- `src/components/ui/` piezas reutilizables · `src/components/three/` escenas 3D con carga diferida
- `src/hooks/` lógica y estado · `src/services/` toda llamada de red · `src/utils/` funciones puras
- `src/content/es.ts` todos los textos visibles · `src/config/` datos del sitio y menús
- `src/styles/index.css` tema Tailwind (`@theme`): colores, tipografía, espaciado, movimiento
- `public/` imágenes y videos estáticos

## Frontend: reglas

- Todo estilo va en Tailwind (clases en el JSX o `@utility` en `index.css`). No hay CSS Modules ni CSS nuevo por componente.
- Componentes solo muestran; la lógica va en un hook. Menos de ~150 líneas por componente.
- Nada de `fetch` en componentes: usar `services/`.
- Nunca poner secretos en variables `VITE_*`.
- Three.js debe quedar fuera de la carga inicial: en `vite.config.ts` el `vite/preload-helper` va en el chunk `react`.
- Marca: #0A0A0B, #2F5BFF, #F4F4F5; fuentes Sora (títulos) e Inter (texto). Los tokens viven en `@theme` de `index.css`.
- Componentes en PascalCase `.tsx`; utilidades y hooks en camelCase `.ts`.

## Backend: reglas

- Código en `.ts` (ESM, imports con extensión `.js` como exige NodeNext). `npm run dev` usa tsx; `npm run build` compila a `dist/`.
- ORM: todo acceso a datos con Sequelize (`src/models/`). Prohibido escribir SQL a mano (`sequelize.query`, `execute`). El esquema se define solo en los modelos.
- Mantener MVC: `src/routes/` → `src/controllers/` → `src/models/`; middlewares y utilidades aparte.
- Pruebas con `node --test` dentro de `bva-backend/`.

## Comandos

Frontend (dentro de `bva-frontend/`): `npm run dev` · `npm run lint` · `npm test` · `npm run build` (incluye `tsc -b`).
Backend (dentro de `bva-backend/`): `npm run dev` · `npm run typecheck` · `npm test` · `npm run build`.

Verificar lint, pruebas y build antes de dar algo por terminado.

## No leer

- No leer otros proyectos de la carpeta `BACKEND` ni de `Documentos`.
