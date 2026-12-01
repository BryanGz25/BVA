import { logger } from './logger.js'

export type ShutdownOptions = {
  server: { close(callback: (error?: Error) => void): unknown; closeAllConnections?(): void }
  /** Cierra lo que quede (base de datos) cuando el servidor ya no atiende. */
  cleanup: () => Promise<void>
  /** Pasado este tiempo se fuerza la salida aunque queden peticiones o conexiones abiertas. */
  timeoutMs?: number
  /** Solo para pruebas: por defecto `process.exit`. */
  exit?: (code: number) => void
}

/**
 * Apagado limpio con tiempo límite: deja de aceptar peticiones, espera las que están en curso,
 * cierra la base y sale con 0. Si algo se cuelga, a los `timeoutMs` sale con 1. El temporizador
 * va con `unref()`: no mantiene vivo un proceso que ya podía terminar. Llamarlo dos veces no repite nada.
 */
export function createShutdown({ server, cleanup, timeoutMs = 10_000, exit = (code) => process.exit(code) }: ShutdownOptions) {
  let started = false
  return (signal = 'SIGTERM') => {
    if (started) return
    started = true
    logger.info('apagando', { signal })
    const force = setTimeout(() => {
      logger.error('el apagado tardó demasiado: se fuerza la salida', { timeoutMs })
      server.closeAllConnections?.()
      exit(1)
    }, timeoutMs)
    force.unref()
    server.close(() => {
      cleanup().then(
        () => {
          clearTimeout(force)
          exit(0)
        },
        (error: unknown) => {
          logger.error('error al cerrar', { error })
          clearTimeout(force)
          exit(1)
        },
      )
    })
  }
}
