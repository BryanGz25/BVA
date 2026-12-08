import { DestroyRef, effect, inject, signal } from '@angular/core'
import { IDLE_POLICY, idlePhase, shouldPing, type IdlePhase } from '../utils/idleSession'
import { openActivityChannel, type ActivityChannel } from '../utils/activityChannel'
import { UNAUTHORIZED_EVENT, isAuthError, readActivity } from '../utils/sessionStore'

const ACTIVITY = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const
/** Como máximo una vez por segundo se avisa a las otras pestañas. */
const PUBLISH_EVERY_MS = 1000

type IdleOptions = {
  /** Solo se vigila con una sesión real abierta. */
  enabled: () => boolean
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
  const phase = signal<IdlePhase>({ phase: 'active' })
  let lastActivity = Date.now()
  let lastPing = Date.now()
  let lastPublish = 0
  let channel: ActivityChannel | null = null
  let expired = false

  const expire = () => {
    if (expired) return
    expired = true
    onExpire()
  }

  const renew = () => {
    const now = Date.now()
    lastActivity = now
    phase.set({ phase: 'active' })
    if (now - lastPublish >= PUBLISH_EVERY_MS) {
      lastPublish = now
      channel?.publish(now)
    }
    if (shouldPing(now, lastPing)) {
      lastPing = now
      ping().catch((error: unknown) => isAuthError(error) && expire())
    }
  }

  const stayConnected = () => {
    lastPing = 0 // fuerza la renovación en el servidor
    lastPublish = 0
    renew()
  }

  // Actividad compartida entre pestañas y 401 de cualquier petición.
  effect((onCleanup) => {
    if (!enabled()) return
    expired = false
    lastActivity = Date.now()
    channel = openActivityChannel((time) => {
      if (time <= lastActivity) return
      lastActivity = time
      phase.set(idlePhase(Date.now(), time, IDLE_POLICY))
    })
    channel.publish(lastActivity)
    window.addEventListener(UNAUTHORIZED_EVENT, expire)
    onCleanup(() => {
      window.removeEventListener(UNAUTHORIZED_EVENT, expire)
      channel?.close()
      channel = null
    })
  })

  effect((onCleanup) => {
    if (!enabled() || phase().phase === 'warning') return
    const onActivity = () => renew()
    ACTIVITY.forEach((e) => window.addEventListener(e, onActivity, { passive: true }))
    onCleanup(() => ACTIVITY.forEach((e) => window.removeEventListener(e, onActivity)))
  })

  effect((onCleanup) => {
    if (!enabled()) return
    const id = window.setInterval(() => {
      if (expired) return
      // La marca guardada cubre un aviso de otra pestaña que no haya llegado.
      lastActivity = Math.max(lastActivity, readActivity())
      const next = idlePhase(Date.now(), lastActivity, IDLE_POLICY)
      phase.set(next)
      if (next.phase === 'expired') expire()
    }, 1000)
    onCleanup(() => window.clearInterval(id))
  })

  inject(DestroyRef).onDestroy(() => channel?.close())
  return { phase: phase.asReadonly(), stayConnected }
}
