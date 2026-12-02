import { panel } from '../content/es'

export const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/

/** El servidor aplica las mismas reglas. Devuelve el mensaje del problema o null. */
export function brandingProblem(color: string, logoUrl: string): string | null {
  if (!HEX_COLOR.test(color)) return panel.branding.badColor
  const url = logoUrl.trim()
  if (url && !/^https:\/\/\S+$/i.test(url)) return panel.branding.badLogo
  return null
}
