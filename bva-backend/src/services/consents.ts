import type { Request } from 'express'
import type { Transaction } from 'sequelize'
import { Consent, type ConsentDocument, type ConsentSubject } from '../models/account.js'
import type { Id } from '../models/shared.js'
import { clientIp } from '../utils/clientIp.js'

export type ConsentItem = { document: ConsentDocument; version: string; accepted: boolean }

/** Versión que se registra cuando el formulario no indicó cuál aceptó. */
export const UNSPECIFIED_VERSION = 'sin-version'

/** Guarda la constancia de cada consentimiento con la IP y el navegador de quien lo dio. */
export async function recordConsents(
  req: Request,
  subject: { kind: ConsentSubject; id: Id; tenantId: Id | null },
  items: ConsentItem[],
  transaction?: Transaction,
): Promise<void> {
  const ip = clientIp(req)
  const userAgent = req.get('user-agent')?.slice(0, 200) ?? null
  for (const item of items) {
    await Consent.create(
      { subjectKind: subject.kind, subjectId: subject.id, tenantId: subject.tenantId, ...item, ip, userAgent },
      { transaction },
    )
  }
}

/**
 * Formulario público de contacto: deja la constancia de la política de privacidad (siempre se
 * exige) y, si los aceptó, de los términos.
 */
export async function recordRequestConsents(
  req: Request,
  request: { id: Id; tenantId: Id | null },
  { privacyVersion, termsAccepted, termsVersion }: { privacyVersion: string | null; termsAccepted: boolean; termsVersion: string | null },
): Promise<void> {
  const items: ConsentItem[] = [{ document: 'privacy', version: privacyVersion ?? UNSPECIFIED_VERSION, accepted: true }]
  if (termsAccepted) items.push({ document: 'terms', version: termsVersion ?? UNSPECIFIED_VERSION, accepted: true })
  await recordConsents(req, { kind: 'client_request', id: request.id, tenantId: request.tenantId }, items)
}
