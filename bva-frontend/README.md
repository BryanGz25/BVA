# bva-frontend

Sitio web de BVA Business Solutions: Angular 22 (componentes standalone, signals, sin zone.js),
prerender de las páginas públicas con `@angular/ssr`, Three.js con carga diferida y Tailwind CSS v4.

La guía completa (estructura, reglas, SEO, despliegue) está en el [README principal](../README.md)
y las reglas de código en [CLAUDE.md](../CLAUDE.md).

## Comandos

```bash
npm run dev        # servidor de desarrollo en http://localhost:5173
npm run lint       # ESLint
npm run typecheck  # TypeScript de la app y de las pruebas
npm test           # pruebas (Vitest)
npm run build      # build de producción: prerender, SEO, CSP y ofuscación en dist/
npm run preview    # sirve dist/ en http://localhost:4173 con las cabeceras y /api reenviado a la API
```
