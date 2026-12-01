import { createHmac, timingSafeEqual } from 'node:crypto'
import { config } from '../config/env.js'

/**
 * Código de seguimiento de una solicitud: "BVA-<id>-<firma>". La firma es un HMAC del id con
 * la llave TRACKING_SECRET, así que no se guarda en la base (no cambia el esquema) y nadie puede
 * inventar un código válido para el id de otra persona. Además de este código, la consulta pide
 * el correo con que se hizo la solicitud.
 * En desarrollo, sin TRACKING_SECRET, la llave es `tracking:<JWT_SECRET>` (la que se usaba antes);
 * en producción TRACKING_SECRET es obligatoria. Si se cambia la llave, los códigos anteriores dejan de servir.
 */
const SIGNATURE_LENGTH = 8
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // sin 0/O ni 1/I, que se confunden al dictarlos

function signature(id: string): string {
  const digest = createHmac('sha256', config.trackingSecret).update(`client_request:${id}`).digest()
  let out = ''
  for (let i = 0; i < SIGNATURE_LENGTH; i += 1) out += ALPHABET[(digest[i] ?? 0) % ALPHABET.length]
  return out
}

/** Código para entregar a la persona después de enviar su solicitud. */
export function trackingCodeFor(id: string | number): string {
  const value = String(id)
  return `BVA-${value}-${signature(value)}`
}

/** Devuelve el id si el código es auténtico; null si está mal escrito o la firma no coincide. */
export function idFromTrackingCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const match = /^BVA-(\d{1,18})-([A-Z0-9]{8})$/.exec(raw.trim().toUpperCase())
  if (!match) return null
  const [, id = '', given = ''] = match
  const expected = Buffer.from(signature(id))
  const received = Buffer.from(given)
  return expected.length === received.length && timingSafeEqual(expected, received) ? id : null
}
