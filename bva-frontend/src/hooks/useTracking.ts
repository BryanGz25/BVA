import { signal } from '@angular/core'
import { trackRequest, type TrackedRequest } from '../services/trackingService'
import { tracking as text } from '../content/es'
import { useLocation } from './useRouter'

type Status = 'idle' | 'searching' | 'found' | 'notFound' | 'error'

function readPrefill(state: unknown): { code: string; email: string } {
  const value = (state as { tracking?: { code?: unknown; email?: unknown } } | null)?.tracking
  return {
    code: typeof value?.code === 'string' ? value.code.slice(0, 40) : '',
    email: typeof value?.email === 'string' ? value.email.slice(0, 254) : '',
  }
}

/** Etapa del camino del servicio que corresponde a cada estado del CRM (null = cerrada). */
export function journeyStage(status: TrackedRequest['status']): number | null {
  if (status === 'new') return 1
  if (status === 'in_progress') return 2
  if (status === 'won') return 3
  return null
}

/**
 * Consulta de seguimiento: código y correo (pueden venir ya escritos al llegar desde el
 * formulario), estado de la búsqueda y resultado. Si llegan los dos datos, busca sola.
 */
export function useTracking() {
  const location = useLocation()
  const initial = readPrefill(location.state())
  const code = signal(initial.code)
  const email = signal(initial.email)
  const status = signal<Status>('idle')
  const message = signal('')
  const result = signal<TrackedRequest | null>(null)

  const search = async () => {
    if (!code().trim() || !email().trim()) {
      status.set('error')
      message.set(text.required)
      return
    }
    status.set('searching')
    message.set('')
    try {
      const found = await trackRequest(code(), email())
      result.set(found)
      status.set(found ? 'found' : 'notFound')
      message.set(found ? '' : text.notFound)
    } catch {
      status.set('error')
      message.set(text.error)
    }
  }

  if (initial.code && initial.email) void search()

  return {
    code,
    email,
    status: status.asReadonly(),
    message: message.asReadonly(),
    result: result.asReadonly(),
    submit: (event: Event) => {
      event.preventDefault()
      void search()
    },
  }
}
