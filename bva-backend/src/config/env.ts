import 'dotenv/config'
import { skipsAdminMfa } from '../utils/devAdminLogin.js'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parsePayments } from './payments.js'
import { parseWaha } from './waha.js'

/** Lee una variable obligatoria o detiene el arranque con un mensaje claro. */
function required(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Falta la variable de entorno ${name} (revisa .env.example)`)
  return value
}

/** Lee un entero dentro de un rango o detiene el arranque. */
function integer(name: string, fallback: number, min: number, max: number): number {
  const value = Number(process.env[name] ?? fallback)
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${name} debe ser un entero entre ${min} y ${max}`)
  }
  return value
}

const isProduction = process.env.NODE_ENV === 'production'

const jwtSecret = required('JWT_SECRET')
if (jwtSecret.length < 32) throw new Error('JWT_SECRET debe tener al menos 32 caracteres')

// Orígenes permitidos para CORS y para las peticiones que cambian datos (lista separada por comas).
const corsOrigins = (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean)
if (corsOrigins.length === 0 || corsOrigins.includes('*')) {
  throw new Error('CORS_ORIGIN debe listar orígenes concretos (nunca *)')
}
if (isProduction && corsOrigins.some((origin) => !origin.startsWith('https://'))) {
  throw new Error('En producción CORS_ORIGIN debe usar https')
}

/** La sesión caduca tras 5 minutos de inactividad como máximo; la cookie caduca a la vez. */
const sessionIdleMinutes = integer('SESSION_IDLE_MINUTES', 5, 1, 5)

// Automatización (n8n): la API avisa de cada solicitud nueva. Es opcional; la URL nunca va al navegador.
const n8nUrl = process.env.N8N_WEBHOOK_URL?.trim() || null
// Dentro del servidor (docker-compose: http://n8n:5678) el tráfico no sale a internet: se permite http.
const N8N_INTERNAL_HOSTS = ['n8n', 'localhost', '127.0.0.1']
const n8nInternal = n8nUrl ? N8N_INTERNAL_HOSTS.includes(new URL(n8nUrl).hostname) : false
if (n8nUrl && isProduction && !n8nUrl.startsWith('https://') && !n8nInternal) {
  throw new Error('En producción N8N_WEBHOOK_URL debe usar https (o el servicio interno http://n8n:5678)')
}
const n8nSecret = process.env.N8N_WEBHOOK_SECRET?.trim() || null
// En producción n8n solo acepta avisos firmados: sin secreto cualquiera podría fabricar uno.
if (n8nUrl && isProduction && !n8nSecret) {
  throw new Error('En producción N8N_WEBHOOK_URL exige N8N_WEBHOOK_SECRET (24 caracteres o más)')
}
if (n8nUrl && n8nSecret && n8nSecret.length < 24) throw new Error('N8N_WEBHOOK_SECRET debe tener al menos 24 caracteres')

// Llave de la firma de los códigos de seguimiento. En producción es obligatoria y propia; en
// desarrollo, si falta, se deriva de JWT_SECRET (así funcionan los códigos ya entregados en local).
const trackingSecretRaw = process.env.TRACKING_SECRET?.trim() || null
if (isProduction && !trackingSecretRaw) throw new Error('Falta la variable de entorno TRACKING_SECRET (revisa .env.example)')
if (trackingSecretRaw && trackingSecretRaw.length < 32) throw new Error('TRACKING_SECRET debe tener al menos 32 caracteres')
const trackingSecret = trackingSecretRaw ?? `tracking:${jwtSecret}`

// WhatsApp con WAHA. Apagado (sin ruta) si falta WAHA_WEBHOOK_SECRET.
const waha = parseWaha(
  {
    secret: process.env.WAHA_WEBHOOK_SECRET,
    sessions: process.env.WAHA_SESSIONS,
    baseUrl: process.env.WAHA_BASE_URL,
    apiKey: process.env.WAHA_API_KEY,
  },
  isProduction,
)

// Venta de agentes de IA: pasarela, IVA, prueba y gracia.
const payments = parsePayments(process.env)

// Inicio de sesión con Google para los usuarios de las empresas. Apagado si falta cualquiera de las
// tres variables; en producción, un juego incompleto detiene el arranque (no se apaga en silencio).
const googleValues = {
  clientId: process.env.GOOGLE_CLIENT_ID?.trim() || null,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET?.trim() || null,
  redirectUri: process.env.GOOGLE_REDIRECT_URI?.trim() || null,
}
const googleSet = Object.values(googleValues).filter(Boolean).length
if (googleSet > 0 && googleSet < 3) {
  throw new Error('Para Google falta alguna de GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET o GOOGLE_REDIRECT_URI')
}
if (googleSet === 3 && isProduction && !googleValues.redirectUri!.startsWith('https://')) {
  throw new Error('En producción GOOGLE_REDIRECT_URI debe usar https')
}

// Llave que cifra los secretos del autenticador (TOTP) de los super administradores. En producción
// es obligatoria y propia; en desarrollo, si falta, se deriva de JWT_SECRET (como el seguimiento).
const mfaKeyRaw = process.env.MFA_ENCRYPTION_KEY?.trim() || null
// Las pruebas (node --test) la ignoran siempre: el .env de esta computadora no cambia lo que prueban.
const devSkipFlag = process.env.NODE_TEST_CONTEXT ? undefined : process.env.DEV_SKIP_ADMIN_MFA
if (isProduction && devSkipFlag) throw new Error('DEV_SKIP_ADMIN_MFA no se permite en producción')
const devSkipAdminMfa = skipsAdminMfa({ flag: devSkipFlag, isProduction, dbHost: process.env.DB_HOST })
if (isProduction && !mfaKeyRaw) throw new Error('Falta la variable de entorno MFA_ENCRYPTION_KEY (revisa .env.example)')
if (mfaKeyRaw && mfaKeyRaw.length < 32) throw new Error('MFA_ENCRYPTION_KEY debe tener al menos 32 caracteres')
const mfaKeyMaterial = mfaKeyRaw ?? `mfa:${jwtSecret}`

// Archivos de las empresas: carpeta fuera del código y del sitio web. En el servidor debe ser un
// volumen persistente y con respaldo.
const filesDir = resolve(process.env.FILES_DIR?.trim() || fileURLToPath(new URL('../../storage/files', import.meta.url)))

const REASONING_EFFORTS = ['none', 'minimal', 'low', 'medium', 'high', 'max'] as const
type ReasoningEffort = (typeof REASONING_EFFORTS)[number]

/** Sin valor no se envía `reasoning_effort` y el proveedor usa su nivel por defecto. */
function parseReasoningEffort(value: string | undefined): ReasoningEffort | undefined {
  const clean = value?.trim()
  if (!clean) return undefined
  if ((REASONING_EFFORTS as readonly string[]).includes(clean)) return clean as ReasoningEffort
  throw new Error(`AGENTS_LLM_REASONING_EFFORT debe ser uno de: ${REASONING_EFFORTS.join(', ')}`)
}

function parseThinking(value: string | undefined): 'disabled' | 'enabled' | 'omit' | undefined {
  if (value === undefined || value === '') return undefined
  if (value === 'disabled' || value === 'enabled' || value === 'omit') return value
  throw new Error('AGENTS_LLM_THINKING debe ser disabled, enabled u omit')
}

/** Configuración validada una sola vez al arrancar. */
export const config = Object.freeze({
  /** null = WhatsApp (WAHA) apagado. */
  waha,
  payments,
  files: Object.freeze({ dir: filesDir }),
  automation: Object.freeze({ webhookUrl: n8nUrl, secret: n8nSecret, timeoutMs: 5000 }),
  /** Llave HMAC de los códigos de seguimiento (`utils/trackingCode.ts`). */
  trackingSecret,
  /** Cifrado de los secretos TOTP en la base (`utils/secretBox.ts`). Nunca sale del servidor. */
  mfaKeyMaterial,
  /** Solo pruebas locales: el super administrador entra sin la app autenticadora (utils/devAdminLogin.ts). */
  devSkipAdminMfa,
  /** Google: enabled solo si hay las tres variables. El secreto nunca sale del servidor. */
  google: Object.freeze({
    enabled: googleSet === 3,
    clientId: googleValues.clientId,
    clientSecret: googleValues.clientSecret,
    redirectUri: googleValues.redirectUri,
  }),
  port: Number(process.env.PORT ?? 4000),
  isProduction,
  corsOrigins: Object.freeze(corsOrigins),
  /** Saltos de proxy de confianza (Nginx, Railway…). Con 0 se ignoran las cabeceras X-Forwarded-*. */
  trustProxy: integer('TRUST_PROXY', isProduction ? 1 : 0, 0, 5),
  db: Object.freeze({
    host: process.env.DB_HOST ?? '127.0.0.1',
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? 'bva_app',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'bva_saas',
  }),
  jwt: Object.freeze({
    secret: jwtSecret,
    issuer: process.env.JWT_ISSUER ?? 'bva-api',
    audience: process.env.JWT_AUDIENCE ?? 'bva-web',
  }),
  session: Object.freeze({
    idleMs: sessionIdleMinutes * 60_000,
    /** Vida máxima de una sesión aunque haya actividad constante. */
    absoluteMs: integer('SESSION_ABSOLUTE_HOURS', 8, 1, 24) * 3_600_000,
    // El prefijo __Host- exige Secure, Path=/ y sin Domain: solo se usa en producción (HTTPS).
    cookieName: isProduction ? '__Host-bva_session' : 'bva_session',
    cookieSecure: isProduction,
  }),
  bcryptRounds: integer('BCRYPT_ROUNDS', 12, 4, 15),
  /** Bloqueos automáticos: intentos fallidos dentro de la ventana antes de bloquear. */
  lockout: Object.freeze({
    maxFailsPerUser: integer('LOGIN_MAX_FAILS_USER', 5, 2, 50),
    maxFailsPerIp: integer('LOGIN_MAX_FAILS_IP', 20, 3, 500),
    windowMs: integer('LOGIN_FAIL_WINDOW_MINUTES', 15, 1, 1440) * 60_000,
  }),
  /** Límite de peticiones por IP (o por usuario con sesión) en cada ventana. */
  rateLimit: Object.freeze({
    windowMs: 15 * 60_000,
    global: integer('RATE_LIMIT_GLOBAL', 600, 10, 100_000),
    login: integer('RATE_LIMIT_LOGIN', 10, 1, 10_000),
    admin: integer('RATE_LIMIT_ADMIN', 600, 10, 100_000),
    publicForm: integer('RATE_LIMIT_PUBLIC_FORM', 10, 1, 10_000),
    tracking: integer('RATE_LIMIT_TRACKING', 30, 1, 10_000),
    /** Webhook de WAHA: por IP y por minuto. */
    waha: integer('RATE_LIMIT_WAHA', 300, 1, 100_000),
    /** Webhook de pagos: por IP y por minuto. */
    paymentWebhook: integer('RATE_LIMIT_PAYMENT_WEBHOOK', 300, 1, 100_000),
  }),
  /**
   * Demostración pública de los agentes: corre la IA real con datos ficticios y sin sesión. Cada
   * ejecución gasta saldo, así que tiene tope por visitante, por día y simultáneo. Al llegar al
   * tope (o si falla la IA) la página muestra un resultado de ejemplo.
   */
  demo: Object.freeze({
    enabled: process.env.AGENTS_DEMO_ENABLED !== 'false',
    /** Ejecuciones en vivo por día entre todos los visitantes (por instancia de la API). */
    dailyRuns: integer('AGENTS_DEMO_DAILY_RUNS', 300, 0, 100_000),
    /** Ejecuciones en vivo al mismo tiempo. */
    concurrentRuns: integer('AGENTS_DEMO_CONCURRENT', 3, 1, 20),
    /** Por IP: por minuto y por hora. */
    perMinute: integer('AGENTS_DEMO_PER_MINUTE', 4, 1, 100),
    perHour: integer('AGENTS_DEMO_PER_HOUR', 30, 1, 1_000),
    /** Tiempo máximo de una ejecución de la demo (ms); menor que el de los agentes reales. */
    deadlineMs: integer('AGENTS_DEMO_DEADLINE_MS', 55_000, 5_000, 90_000),
  }),
  // Agentes de IA. Sin llave la API arranca igual y los agentes responden 503.
  agents: Object.freeze({
    apiKey: process.env.AGENTS_LLM_API_KEY ?? '',
    baseUrl: process.env.AGENTS_LLM_BASE_URL ?? 'https://api.deepseek.com',
    model: process.env.AGENTS_LLM_MODEL ?? 'deepseek-flash',
    /**
     * Modelo por nivel de agente (ver `AGENT_TIERS` en el paquete de agentes). El estándar es
     * AGENTS_LLM_MODEL; los otros dos, si faltan, usan ese mismo.
     */
    models: Object.freeze({
      light: process.env.AGENTS_LLM_MODEL_LIGHT?.trim() || (process.env.AGENTS_LLM_MODEL ?? 'deepseek-flash'),
      standard: process.env.AGENTS_LLM_MODEL ?? 'deepseek-flash',
      advanced: process.env.AGENTS_LLM_MODEL_ADVANCED?.trim() || (process.env.AGENTS_LLM_MODEL ?? 'deepseek-flash'),
    }),
    /** disabled (recomendado para agentes), enabled u omit (proveedores que no conocen el parámetro). */
    thinking: parseThinking(process.env.AGENTS_LLM_THINKING),
    /**
     * Esfuerzo de razonamiento (`reasoning_effort`). Gemini: minimal, low, medium o high (en Gemini 3
     * no se apaga). DeepSeek: low, high o max. Vacío: no se envía (comportamiento de siempre).
     */
    reasoningEffort: parseReasoningEffort(process.env.AGENTS_LLM_REASONING_EFFORT),
    /** Tope de una respuesta del bot de WhatsApp: el cliente espera en el chat. */
    whatsappDeadlineMs: integer('AGENTS_WHATSAPP_DEADLINE_MS', 45_000, 5_000, 120_000),
    /**
     * Horas que el bot calla en un chat después de pasarlo a una persona, o después de que una
     * persona escribió en él. Si nadie respondió, vuelve a contestar al vencer.
     */
    whatsappPauseHours: integer('AGENTS_WHATSAPP_PAUSE_HOURS', 2, 1, 168),
    /**
     * Tiempo máximo de una ejecución pedida por HTTP. Cloudflare (nube naranja) corta a los 100 s
     * con un 524: por debajo de eso el cliente siempre recibe la respuesta, y una ejecución que se
     * pasa termina en error y se devuelve al cupo en vez de cobrarse sin que nadie la vea.
     */
    runDeadlineMs: integer('AGENTS_RUN_DEADLINE_MS', 90_000, 1_000, 150_000),
    /**
     * Slug de la empresa de BVA. Solo sirve para MARCARLA al arrancar (`isPlatform`) si todavía
     * ninguna lo está; el acceso a los agentes internos se decide por `tenants.is_platform`.
     */
    platformTenantSlug: process.env.BVA_PLATFORM_TENANT_SLUG ?? 'bva',
  }),
})
