/**
 * Cierre de sesión por inactividad en el navegador. Debe coincidir con el servidor
 * (SESSION_IDLE_MINUTES del backend, máximo 5): la cookie, el token y la sesión caducan a la vez.
 */
export const IDLE_POLICY = Object.freeze({
  /** Minutos sin actividad hasta cerrar la sesión. */
  idleMs: 5 * 60_000,
  /** Cuánto antes del cierre se avisa. */
  warnMs: 60_000,
  /** Cada cuánto, como máximo, una actividad renueva la sesión en el servidor. */
  pingEveryMs: 60_000,
})

export type IdlePhase = { phase: 'active' } | { phase: 'warning'; secondsLeft: number } | { phase: 'expired' }

/** En qué momento de la sesión estamos según la última actividad. */
export function idlePhase(now: number, lastActivity: number, policy = IDLE_POLICY): IdlePhase {
  const idle = now - lastActivity
  if (idle >= policy.idleMs) return { phase: 'expired' }
  const left = policy.idleMs - idle
  if (left <= policy.warnMs) return { phase: 'warning', secondsLeft: Math.ceil(left / 1000) }
  return { phase: 'active' }
}

/** Una actividad renueva la sesión en el servidor si pasó suficiente tiempo desde la última vez. */
export const shouldPing = (now: number, lastPing: number, policy = IDLE_POLICY) => now - lastPing >= policy.pingEveryMs
