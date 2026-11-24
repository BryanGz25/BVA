# bva-backend

API multi-tenant de BVA Business Solutions: Node.js 20+, TypeScript, Express 5, MySQL 8 con el ORM Sequelize, JWT y bcrypt. No se escribe SQL a mano: todo pasa por los modelos.

## Arranque

```bash
cp .env.example .env          # llenar DB_* y JWT_SECRET (mínimo 32 caracteres)
npm install                   # la base de datos (vacía) debe existir; las tablas las crea Sequelize
npm run dev      # tsx watch
npm run build    # compila a dist/
npm start        # node dist/server.js
```

Al arrancar, Sequelize crea las tablas que falten a partir de los modelos (`sequelize.sync()`; no modifica las existentes).
`npm test` corre las pruebas con SQLite en memoria, sin necesitar MySQL.

## Estructura

| Carpeta | Contenido |
| --- | --- |
| `src/config/` | Variables de entorno validadas y conexión de Sequelize |
| `src/models/` | Modelos Sequelize (22 tablas, incluidas logística y cuentas por cobrar), relaciones y reglas; las consultas siempre filtran por `tenantId` |
| `src/controllers/` | Validan la entrada y responden |
| `src/routes/` | Rutas y qué middleware protege cada una |
| `src/middlewares/` | `verifyToken` (JWT), `verifyAgentAuth` (JWT o token de agente), `requireRole`, manejo de errores |
| `src/services/` | Cliente de IA, puerto de datos de los agentes (paquete `../agents`) y fuentes externas (tipo de cambio BCCR, clima) |
| `src/scripts/` | `grantAgentLicense`: activa licencias de agentes (`npm run agents:license`) |

## Rutas

| Método | Ruta | Acceso |
| --- | --- | --- |
| GET | `/api/health` | Pública |
| POST | `/api/auth/login` | Pública, máximo 10 intentos cada 15 min por IP |
| GET | `/api/tenants/:slug/theme` | Pública: color y logo para la marca blanca |
| GET | `/api/auth/me` | Token |
| POST | `/api/users` | Token con rol owner o admin |
| GET | `/api/agents` | JWT o token de agente: catálogo, licencias y qué puede ejecutar |
| POST | `/api/agents/:slug/run` · `/api/agents/rag/ask` | JWT (según rol) o token de agente (según alcance); licencia vigente; 20 por minuto por empresa |
| GET | `/api/agent-runs` | JWT: owner, admin y viewer ven la empresa; agent solo las suyas |
| POST | `/api/agent-runs/:id/approve` | JWT con rol owner o admin |
| GET · POST · DELETE | `/api/agent-tokens` · `/api/agent-tokens/:id` | JWT con rol owner o admin |

Los agentes de IA viven en [`../agents`](../agents/README.md). `npm run dev`, `build`, `typecheck` y `test` compilan antes ese paquete.

## Seguridad

- **Contraseñas con bcrypt**, costo 12. Se rechazan las de menos de 8 caracteres y las de más de 72 bytes, porque bcrypt ignoraría el resto. Si se sube el costo, el hash se renueva solo en el siguiente inicio de sesión.
- **El inicio de sesión no revela nada.** Siempre responde lo mismo y tarda lo mismo, exista o no el correo.
- **JWT solo HS256**, con emisor, audiencia y vencimiento. Lleva el id del usuario, el tenant y el rol, nada más.
- **El tenant sale siempre del token**, nunca del cuerpo de la petición.
- **Aislamiento por tenant en el código.** Todo modelo lleva `tenantId` y las consultas lo filtran. Sequelize crea claves foráneas simples, no compuestas `(tenant_id, id)`, así que la base de datos ya no impide por sí sola mezclar datos de dos negocios: cada consulta nueva debe filtrar por tenant.
- **Validaciones en los modelos** (slug, color, precios >= 0, fechas ordenadas, total = subtotal + impuesto) en lugar de restricciones CHECK de MySQL.
- **Sin inyección SQL:** el ORM envía los valores como parámetros.
