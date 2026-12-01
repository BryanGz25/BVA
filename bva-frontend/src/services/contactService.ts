import { postJson } from './httpClient'
import { API_URL } from './apiBase'
import { LEGAL } from '../config/legal'

const WEBHOOK_URL = import.meta.env.VITE_CONTACT_WEBHOOK_URL as string | undefined

/** Lo que la persona armó antes de escribir (si vino de un asistente). */
export type Offering = 'white_page' | 'modular' | 'custom' | 'agents'

/** Página blanca o modular: es una contratación y exige aceptar los términos. */
export const isPurchase = (offering: Offering | null): offering is 'white_page' | 'modular' =>
  offering === 'white_page' || offering === 'modular'

/** Datos del formulario de contacto tal como los escribe la persona. */
export type ContactRequest = {
  name: string
  email: string
  whatsapp: string
  business: string
  message: string
  /** Si viene de armar una página: es una solicitud de compra y exige aceptar los términos. */
  offering: Offering | null
  termsAccepted: boolean
}

/**
 * Envía la solicitud a la API de BVA, que la guarda en el CRM del panel y devuelve el código de
 * seguimiento. Si hay webhook de n8n configurado, también le avisa (sin bloquear si falla).
 */
export async function sendContactRequest(data: ContactRequest): Promise<{ trackingCode: string | null }> {
  const purchase = isPurchase(data.offering)
  const payload = {
    name: data.name.trim(),
    email: data.email.trim(),
    phone: data.whatsapp.trim() || null,
    businessType: data.business.trim() || null,
    message: data.message.trim(),
    // La API aún no tiene el tipo «a la medida»: llega como consulta y el mensaje lo describe.
    offering: purchase ? data.offering : null,
    intent: purchase ? 'purchase' : 'contact',
    consent: true,
    privacyVersion: LEGAL.privacyVersion,
    termsAccepted: purchase && data.termsAccepted,
    termsVersion: purchase ? LEGAL.termsVersion : null,
  }

  const reply = await postJson(`${API_URL}/requests`, payload)
  const trackingCode =
    reply && typeof reply === 'object' && 'trackingCode' in reply && typeof reply.trackingCode === 'string'
      ? reply.trackingCode
      : null

  if (WEBHOOK_URL) {
    // Aviso a la automatización: la solicitud ya quedó guardada, así que un fallo aquí no se muestra.
    postJson(WEBHOOK_URL, { ...payload, trackingCode, source: 'web-bva' }).catch(() => undefined)
  }
  return { trackingCode }
}
