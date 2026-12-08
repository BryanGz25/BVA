# Instrucciones para agentes de IA (Codex y otros)

Lea también `CLAUDE.md`: las reglas del proyecto son las mismas para todos los agentes.

## Antes de empezar

1. Lea `docs/tareas/README.md`: el tablero dice qué tarea es suya y cuáles están tomadas por otro agente. **No toque una tarea asignada a otro.**
2. Cree su rama desde la rama base que indica la tarea, nunca desde `main`.
3. Trabaje solo en los archivos que la tarea indica. Si necesita tocar otros, anótelo en el PR.

## Reglas clave (resumen de CLAUDE.md)

- Todo en TypeScript. Estilos solo con Tailwind (clases o `@utility` en `index.css`), sin CSS nuevo.
- Textos visibles en español de Costa Rica, tratando de «usted», y en `bva-frontend/src/content/es.ts`.
- Frontend: los componentes solo muestran (menos de ~150 líneas); la lógica va en hooks y las llamadas de red en `services/`.
- Paneles (`/panel`, `/admin`): colores con los tokens del tema (`bg-surface`, `text-fg`, `text-dim`, `border-edge`, `bg-subtle`, `bg-canvas`), no `bg-white` ni `text-ink`, para que funcione el modo oscuro.
- Backend: MVC (`routes` → `controllers` → `models`), acceso a datos solo con Sequelize (prohibido SQL a mano), imports con extensión `.js`.
- Esquema nuevo solo con una migración en `bva-backend/src/migrations/index.ts`.
- Pruebas con `node --test` en el backend y Vitest (vía `ng test`) en el frontend.

## Antes de abrir el PR

```bash
cd agents && npm test
cd ../bva-backend && npm run typecheck && npm test && npm run build
cd ../bva-frontend && npm run lint && npm test && npm run build
```

- Abra el PR hacia la rama base de la tarea; no lo acepte usted.
- Termine el mensaje de cada commit con una línea `Co-Authored-By` de su herramienta.
- Al terminar, **tache su tarea** en `docs/tareas/README.md` y en `docs/Estado_del_proyecto_2026-12-01.md` con `~~texto~~`, más una nota con el número de PR.
- No suba `.env`, llaves, `bva-frontend/package-lock.json` si solo cambian marcas `"peer"`, ni la carpeta `.claude/`.
