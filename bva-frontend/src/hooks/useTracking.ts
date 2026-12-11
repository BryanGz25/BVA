import { signal } from '@angular/core'
import { sendTrackingMessage, trackRequest, type TrackedRequest } from '../services/trackingService'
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

/** Estados en los que la solicitud ya no recibe mensajes (el backend responde 409). */
export const isClosedRequest = (status: TrackedRequest['status']) => journeyStage(status) === null

type ReplyStatus = 'idle' | 'sending' | 'sent' | 'error'

/**
 * Consulta de seguimiento: código y correo (pueden venir ya escritos al llegar desde el
 * formulario), estado de la búsqueda y resultado. Si llegan los dos datos, busca sola.
 * Con la solicitud abierta, la persona puede escribir un mensaje nuevo sobre ella.
 */
export function useTracking() {
  const location = useLocation()
  const initial = readPrefill(location.state())
  const code = signal(initial.code)
  const email = signal(initial.email)
  const status = signal<Status>('idle')
  const message = signal('')
  const result = signal<TrackedRequest | null>(null)
  /** Código y correo con que se encontró la solicitud: los mensajes se envían con ellos. */
  let found: { code: string; email: string } | null = null
  const reply = signal('')
  const replyStatus = signal<ReplyStatus>('idle')
  const replyMessage = signal('')

  const sendReply = async () => {
    const body = reply().trim()
    if (!found || !body || replyStatus() === 'sending') return
    replyStatus.set('sending')
    replyMessage.set('')
    const answer = await sendTrackingMessage(found.code, found.email, body)
    if (typeof answer === 'string') {
      replyStatus.set('error')
      replyMessage.set(text.thread.errors[answer])
      return
    }
    result.set(answer)
    reply.set('')
    replyStatus.set('sent')
    replyMessage.set(text.thread.sent)
  }

  const search = async () => {
    if (!code().trim() || !email().trim()) {
      status.set('error')
      message.set(text.required)
      return
    }
    status.set('searching')
    message.set('')
    try {
      const request = await trackRequest(code(), email())
      result.set(request)
      found = request ? { code: code(), email: email() } : null
      replyStatus.set('idle')
      replyMessage.set('')
      status.set(request ? 'found' : 'notFound')
      message.set(request ? '' : text.notFound)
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
    reply,
    replyStatus: replyStatus.asReadonly(),
    replyMessage: replyMessage.asReadonly(),
    sendReply: (event: Event) => {
      event.preventDefault()
      void sendReply()
    },
    submit: (event: Event) => {
      event.preventDefault()
      void search()
    },
  }
}
