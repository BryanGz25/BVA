import { LegalDocument, type LegalDocumentKey } from '../models/platformContent.js'
import { HttpError } from '../utils/httpError.js'

/**
 * Versión de los textos fijos del sitio (bva-frontend/src/config/legal.ts). Rige mientras BVA no
 * publique una versión desde /admin; al publicar, la vigente es la última publicada.
 */
export const STATIC_LEGAL_VERSIONS: Readonly<Record<LegalDocumentKey, string>> = Object.freeze({
  terminos: '2026-11-30',
  privacidad: '2026-11-30',
  cookies: '2026-11-30',
})

/** La versión que rige hoy: la última publicada o, si nunca se publicó, la del texto fijo. */
export async function currentLegalVersion(key: LegalDocumentKey): Promise<string> {
  return (await LegalDocument.latest(key))?.version ?? STATIC_LEGAL_VERSIONS[key]
}

/**
 * La constancia de un consentimiento debe decir qué texto vio la persona. Si el formulario trae una
 * versión que ya no rige (BVA publicó otra mientras la página estaba abierta), se pide recargar.
 */
export async function assertCurrentLegal(accepted: { terms?: string | null; privacy?: string | null }): Promise<void> {
  const checks: [LegalDocumentKey, string | null | undefined][] = [['terminos', accepted.terms], ['privacidad', accepted.privacy]]
  for (const [key, version] of checks) {
    if (version && version !== (await currentLegalVersion(key))) {
      throw new HttpError(409, 'Los términos o la política de privacidad cambiaron. Recargue la página y revíselos de nuevo.', { code: 'legal_outdated' })
    }
  }
}
