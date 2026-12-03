/** Valida una versión nueva de un texto legal con las mismas reglas que la API. */
import type { LegalInput } from '../services/adminLegalService'
import { adminLive } from '../content/es'

const { errors } = adminLive.legal

export const LEGAL_LIMITS = { version: 40, title: 150, body: 40_000 } as const

/** Devuelve el cuerpo para la API o el mensaje del primer problema. */
export function toLegalInput(form: LegalInput): LegalInput | string {
  const version = form.version.trim()
  const title = form.title.trim()
  const body = form.body.trim()
  if (!/^[\w.-]+$/.test(version) || version.length > LEGAL_LIMITS.version) return errors.version
  if (!title || title.length > LEGAL_LIMITS.title) return errors.title
  if (!body || body.length > LEGAL_LIMITS.body) return errors.body
  return { version, title, body }
}
