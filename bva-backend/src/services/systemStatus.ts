import { config } from '../config/env.js'
import { AuditLog } from '../models/security.js'
import { MIGRATIONS, pendingMigrations } from '../migrations/index.js'
import { smtpConfigured } from './mailer.js'

const TIMEOUT_MS = 3000
type Check = { id: string; state: 'ok' | 'off' | 'error'; detail: string; ms?: number }

async function timed<T>(work: () => Promise<T>): Promise<{ value?: T; error?: Error; ms: number }> {
  const started = performance.now()
  let timer: NodeJS.Timeout | undefined
  try {
    const timeout = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => reject(new Error('No respondió a tiempo')), TIMEOUT_MS)
    })
    return { value: await Promise.race([work(), timeout]), ms: Math.round(performance.now() - started) }
  } catch (error) {
    return { error: error as Error, ms: Math.round(performance.now() - started) }
  } finally {
    clearTimeout(timer)
  }
}

/** Dirección sin ruta ni credenciales: solo protocolo y servidor (nada secreto sale al panel). */
const origin = (url: string | null | undefined) => {
  if (!url) return ''
  try {
    return new URL(url).origin
  } catch {
    return ''
  }
}

/**
 * Estado del sistema para el panel: base de datos (y migraciones), correo, IA, n8n y WAHA.
 * Solo dice si cada pieza está configurada y responde; nunca devuelve llaves ni secretos.
 */
export async function systemStatus(): Promise<{ checks: Check[]; runtime: Record<string, string | number> }> {
  const sequelize = AuditLog.sequelize!
  const db = await timed(() => sequelize.authenticate())
  const pending = db.error ? [] : await pendingMigrations(sequelize)
  const waha = config.waha
  const checks: Check[] = [
    { id: 'database', state: db.error ? 'error' : 'ok', detail: db.error ? 'La base de datos no responde' : sequelize.getDialect(), ms: db.ms },
    {
      id: 'migrations',
      state: db.error ? 'error' : pending.length ? 'error' : 'ok',
      detail: pending.length ? `Pendientes: ${pending.join(', ')}` : `${MIGRATIONS.length} aplicadas`,
    },
    { id: 'smtp', state: smtpConfigured() ? 'ok' : 'off', detail: smtpConfigured() ? 'Configurado' : 'Sin SMTP: los correos no salen' },
    { id: 'ai', state: config.agents.apiKey ? 'ok' : 'off', detail: config.agents.apiKey ? `${config.agents.model} · ${origin(config.agents.baseUrl)}` : 'Sin AGENTS_LLM_API_KEY: los agentes responden 503' },
    { id: 'n8n', state: config.automation.webhookUrl ? 'ok' : 'off', detail: config.automation.webhookUrl ? origin(config.automation.webhookUrl) : 'Sin N8N_WEBHOOK_URL' },
    { id: 'waha', state: waha ? 'ok' : 'off', detail: waha ? `${waha.sessions.size} sesiones${waha.api ? ` · ${origin(waha.api.baseUrl)}` : ' · solo recibe'}` : 'Sin WAHA_WEBHOOK_SECRET' },
  ]
  return {
    checks,
    runtime: {
      node: process.version,
      uptimeMinutes: Math.round(process.uptime() / 60),
      memoryMb: Math.round(process.memoryUsage().rss / 1_048_576),
      environment: config.isProduction ? 'production' : 'development',
    },
  }
}
