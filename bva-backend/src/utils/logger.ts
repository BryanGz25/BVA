import { AsyncLocalStorage } from 'node:async_hooks'

/**
 * Logger estructurado mínimo, sin dependencias: cada línea es un JSON con nivel, hora, mensaje,
 * el id de la petición en curso (si hay una) y los campos que se pasen. Los errores se
 * serializan con nombre, mensaje y stack. Nunca se registran cuerpos de petición ni secretos.
 *
 * Nivel con LOG_LEVEL (debug, info, warn, error, silent). Por defecto `info`; dentro de
 * `node --test` baja a `warn` para no ensuciar la salida de las pruebas.
 */
const LEVELS = { debug: 10, info: 20, warn: 30, error: 40, silent: 100 } as const
export type LogLevel = Exclude<keyof typeof LEVELS, 'silent'>
type Fields = Record<string, unknown>

/** Contexto de la petición en curso (lo fija el middleware `requestId`). */
export const requestContext = new AsyncLocalStorage<{ requestId: string }>()

function levelFromEnv(): number {
  const raw = process.env.LOG_LEVEL?.trim().toLowerCase()
  if (raw && raw in LEVELS) return LEVELS[raw as keyof typeof LEVELS]
  return process.env.NODE_TEST_CONTEXT ? LEVELS.warn : LEVELS.info
}
const threshold = levelFromEnv()

/** Convierte errores (también anidados en los campos) en objetos que JSON sí puede mostrar. */
function serialize(value: unknown): unknown {
  if (value instanceof Error) return { name: value.name, message: value.message, stack: value.stack }
  return value
}

function write(level: LogLevel, msg: string, fields: Fields = {}): void {
  if (LEVELS[level] < threshold) return
  const entry: Fields = { level, time: new Date().toISOString(), msg }
  const requestId = requestContext.getStore()?.requestId
  if (requestId) entry.requestId = requestId
  for (const [key, value] of Object.entries(fields)) entry[key] = serialize(value)
  let line: string
  try {
    line = JSON.stringify(entry)
  } catch {
    line = JSON.stringify({ level, time: entry.time, msg, requestId, note: 'campos no serializables' })
  }
  if (LEVELS[level] >= LEVELS.warn) process.stderr.write(`${line}\n`)
  else process.stdout.write(`${line}\n`)
}

export const logger = Object.freeze({
  debug: (msg: string, fields?: Fields) => write('debug', msg, fields),
  info: (msg: string, fields?: Fields) => write('info', msg, fields),
  warn: (msg: string, fields?: Fields) => write('warn', msg, fields),
  error: (msg: string, fields?: Fields) => write('error', msg, fields),
})
