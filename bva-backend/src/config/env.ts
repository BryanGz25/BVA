import 'dotenv/config'

/** Lee una variable obligatoria o detiene el arranque con un mensaje claro. */
function required(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Falta la variable de entorno ${name} (revisa .env.example)`)
  return value
}

const jwtSecret = required('JWT_SECRET')
if (jwtSecret.length < 32) throw new Error('JWT_SECRET debe tener al menos 32 caracteres')

const bcryptRounds = Number(process.env.BCRYPT_ROUNDS ?? 12)
if (!Number.isInteger(bcryptRounds) || bcryptRounds < 4 || bcryptRounds > 15) {
  throw new Error('BCRYPT_ROUNDS debe ser un entero entre 4 y 15')
}

function parseThinking(value: string | undefined): 'disabled' | 'enabled' | 'omit' | undefined {
  if (value === undefined || value === '') return undefined
  if (value === 'disabled' || value === 'enabled' || value === 'omit') return value
  throw new Error('AGENTS_LLM_THINKING debe ser disabled, enabled u omit')
}

/** Configuración validada una sola vez al arrancar. */
export const config = Object.freeze({
  port: Number(process.env.PORT ?? 4000),
  isProduction: process.env.NODE_ENV === 'production',
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  db: Object.freeze({
    host: process.env.DB_HOST ?? '127.0.0.1',
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? 'bva_app',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'bva_saas',
  }),
  jwt: Object.freeze({
    secret: jwtSecret,
    expiresIn: process.env.JWT_EXPIRES_IN ?? '1h',
    issuer: process.env.JWT_ISSUER ?? 'bva-api',
    audience: process.env.JWT_AUDIENCE ?? 'bva-web',
  }),
  bcryptRounds,
  // Agentes de IA. Sin llave la API arranca igual y los agentes responden 503.
  agents: Object.freeze({
    apiKey: process.env.AGENTS_LLM_API_KEY ?? '',
    baseUrl: process.env.AGENTS_LLM_BASE_URL ?? 'https://api.deepseek.com',
    model: process.env.AGENTS_LLM_MODEL ?? 'deepseek-flash',
    /** disabled (recomendado para agentes), enabled u omit (proveedores que no conocen el parámetro). */
    thinking: parseThinking(process.env.AGENTS_LLM_THINKING),
    /** Slug de la empresa de BVA: solo ella usa los agentes internos (seguimiento de clientes). */
    platformTenantSlug: process.env.BVA_PLATFORM_TENANT_SLUG ?? 'bva',
  }),
})
