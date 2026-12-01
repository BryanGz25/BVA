/**
 * Casos de éxito REALES, con permiso por escrito del negocio. No invente casos ni testimonios.
 * Con la lista vacía la sección de la portada no se muestra.
 */
export type SuccessStory = {
  business: string
  /** Qué se hizo, en una o dos frases. */
  summary: string
  /** Resultado medible (p. ej. «8 horas menos por semana»). */
  result: string
  /** Cita textual autorizada y quién la dijo. */
  quote?: { text: string; author: string }
  /** Enlace a la reseña pública (p. ej. de Google). */
  reviewUrl?: string
}

export const SUCCESS_STORIES: readonly SuccessStory[] = Object.freeze([])
