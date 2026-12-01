import { useCallback, useEffect, useRef, useState } from 'react'
import { IDLE_POLICY, idlePhase, shouldPing, type IdlePhase } from '../utils/idleSession'

const ACTIVITY = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const

type IdleOptions = {
  /** Solo se vigila con una sesión real abierta. */
  enabled: boolean
  /** Renueva la sesión en el servidor (p. ej. GET /admin/auth/me). Si falla con 401, onExpire. */
  ping: () => Promise<void>
  /** Cierra la sesión y lleva a ingresar. */
  onExpire: () => void
}

/**
 * Vigila la actividad en el panel: mientras se usa, renueva la sesión en el servidor (como mucho
 * una vez por minuto); sin actividad, avisa el último minuto y, al cumplirse el plazo, cierra.
 * Mientras se muestra el aviso, mover el mouse no cuenta: hay que elegir «Seguir conectado».
 */
export function useIdleSession({ enabled, ping, onExpire }: IdleOptions) {
  const [phase, setPhase] = useState<IdlePhase>({ phase: 'active' })
  const lastActivity = useRef(Date.now())
  const lastPing = useRef(Date.now())
  const warning = phase.phase === 'warning'

  const renew = useCallback(() => {
    lastActivity.current = Date.now()
    setPhase({ phase: 'active' })
    if (shouldPing(Date.now(), lastPing.current)) {
      lastPing.current = Date.now()
      ping().catch(onExpire)
    }
  }, [ping, onExpire])

  const stayConnected = useCallback(() => {
    lastPing.current = 0 // fuerza la renovación en el servidor
    renew()
  }, [renew])

  useEffect(() => {
    if (!enabled || warning) return undefined
    const onActivity = () => renew()
    ACTIVITY.forEach((e) => window.addEventListener(e, onActivity, { passive: true }))
    return () => ACTIVITY.forEach((e) => window.removeEventListener(e, onActivity))
  }, [enabled, warning, renew])

  useEffect(() => {
    if (!enabled) return undefined
    const id = window.setInterval(() => {
      const next = idlePhase(Date.now(), lastActivity.current, IDLE_POLICY)
      setPhase(next)
      if (next.phase === 'expired') onExpire()
    }, 1000)
    return () => window.clearInterval(id)
  }, [enabled, onExpire])

  return { phase, stayConnected }
}
