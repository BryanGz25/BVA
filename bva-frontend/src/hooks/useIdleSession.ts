import { useCallback, useEffect, useRef, useState } from 'react'
import { IDLE_POLICY, idlePhase, shouldPing, type IdlePhase } from '../utils/idleSession'
import { openActivityChannel, type ActivityChannel } from '../utils/activityChannel'
import { UNAUTHORIZED_EVENT, isAuthError, readActivity } from '../utils/sessionStore'

const ACTIVITY = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const
/** Como máximo una vez por segundo se avisa a las otras pestañas. */
const PUBLISH_EVERY_MS = 1000

type IdleOptions = {
  /** Solo se vigila con una sesión real abierta. */
  enabled: boolean
  /** Renueva la sesión en el servidor (p. ej. GET /admin/auth/me). Si responde 401/403, expira. */
  ping: () => Promise<void>
  /** Cierra la sesión y lleva a ingresar. Se llama una sola vez. */
  onExpire: () => void
}

/**
 * Vigila la actividad en el panel: mientras se usa (en cualquier pestaña), renueva la sesión en el
 * servidor como mucho una vez por minuto; sin actividad, avisa el último minuto y, al cumplirse el
 * plazo, cierra. Mientras se muestra el aviso, mover el mouse no cuenta: hay que elegir
 * «Seguir conectado». Un fallo de red al renovar no cierra la sesión.
 */
export function useIdleSession({ enabled, ping, onExpire }: IdleOptions) {
  const [phase, setPhase] = useState<IdlePhase>({ phase: 'active' })
  const lastActivity = useRef(Date.now())
  const lastPing = useRef(Date.now())
  const lastPublish = useRef(0)
  const channel = useRef<ActivityChannel | null>(null)
  const expired = useRef(false)
  const expireRef = useRef(onExpire)
  const warning = phase.phase === 'warning'

  useEffect(() => {
    expireRef.current = onExpire
  }, [onExpire])

  const expire = useCallback(() => {
    if (expired.current) return
    expired.current = true
    expireRef.current()
  }, [])

  const renew = useCallback(() => {
    const now = Date.now()
    lastActivity.current = now
    setPhase({ phase: 'active' })
    if (now - lastPublish.current >= PUBLISH_EVERY_MS) {
      lastPublish.current = now
      channel.current?.publish(now)
    }
    if (shouldPing(now, lastPing.current)) {
      lastPing.current = now
      ping().catch((error: unknown) => isAuthError(error) && expire())
    }
  }, [ping, expire])

  const stayConnected = useCallback(() => {
    lastPing.current = 0 // fuerza la renovación en el servidor
    lastPublish.current = 0
    renew()
  }, [renew])

  // Actividad compartida entre pestañas y 401 de cualquier petición.
  useEffect(() => {
    if (!enabled) return undefined
    expired.current = false
    lastActivity.current = Date.now()
    channel.current = openActivityChannel((time) => {
      if (time <= lastActivity.current) return
      lastActivity.current = time
      setPhase(idlePhase(Date.now(), time, IDLE_POLICY))
    })
    channel.current.publish(lastActivity.current)
    window.addEventListener(UNAUTHORIZED_EVENT, expire)
    return () => {
      window.removeEventListener(UNAUTHORIZED_EVENT, expire)
      channel.current?.close()
      channel.current = null
    }
  }, [enabled, expire])

  useEffect(() => {
    if (!enabled || warning) return undefined
    const onActivity = () => renew()
    ACTIVITY.forEach((e) => window.addEventListener(e, onActivity, { passive: true }))
    return () => ACTIVITY.forEach((e) => window.removeEventListener(e, onActivity))
  }, [enabled, warning, renew])

  useEffect(() => {
    if (!enabled) return undefined
    const id = window.setInterval(() => {
      if (expired.current) return
      // La marca guardada cubre un aviso de otra pestaña que no haya llegado.
      lastActivity.current = Math.max(lastActivity.current, readActivity())
      const next = idlePhase(Date.now(), lastActivity.current, IDLE_POLICY)
      setPhase(next)
      if (next.phase === 'expired') expire()
    }, 1000)
    return () => window.clearInterval(id)
  }, [enabled, expire])

  return { phase, stayConnected }
}
