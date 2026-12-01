import type { Request, Response } from 'express'
import { Tenant } from '../models/index.js'
import { Campaign, ClientRequest, OFFERINGS, TenantModule } from '../models/platform.js'
import { audited } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { bodyOf, email, oneOf, optionalText, text } from '../utils/validate.js'
import { idFromTrackingCode, trackingCodeFor } from '../utils/trackingCode.js'
import { notifyAutomation } from '../utils/automation.js'
import { recordRequestConsents } from '../services/consents.js'

/**
 * GET /api/tenants/:slug/site — lo que la página de un cliente necesita para dibujarse:
 * su marca, los módulos habilitados y las promociones y campañas vigentes.
 * Las campañas solo salen si el super administrador activó el módulo "campaigns".
 */
export async function getSite(req: Request, res: Response): Promise<void> {
  const tenant = await Tenant.findActiveBySlug(req.params.slug)
  if (!tenant) throw new HttpError(404, 'Negocio no encontrado')
  const modules = await TenantModule.enabledKeys(tenant.id)
  const campaigns = modules.includes('campaigns') ? await Campaign.visibleFor(tenant.id) : []
  res.set('Cache-Control', 'public, max-age=60')
  res.json({
    slug: tenant.slug,
    name: tenant.name,
    primaryColor: tenant.primaryColor,
    logoUrl: tenant.logoUrl,
    modules,
    promotions: campaigns.map((item) => ({
      id: item.id,
      kind: item.kind,
      title: item.title,
      description: item.description,
      discountPercent: item.discountPercent,
      imageUrl: item.imageUrl,
      ctaLabel: item.ctaLabel,
      ctaUrl: item.ctaUrl,
      startsAt: item.startsAt,
      endsAt: item.endsAt,
    })),
  })
}

/** Versión de un documento legal aceptado (p. ej. "2026-11-30"): texto corto, opcional. */
function legalVersion(value: unknown, label: string): string | null {
  const version = optionalText(value, label, 40) ?? null
  if (version && !/^[\w.-]+$/.test(version)) throw new HttpError(400, `${label}: formato no válido`)
  return version
}

/**
 * POST /api/requests — formulario de contacto público (de la web de BVA o de la de un cliente).
 * Pide consentimiento expreso (Ley 8968) y tiene un campo trampa `website` para bots.
 * Con `intent: "purchase"` (viene de armar una página) es una solicitud de compra y exige
 * aceptar los términos. Responde con el código para darle seguimiento en /seguimiento.
 */
export async function createRequest(req: Request, res: Response): Promise<void> {
  const body = bodyOf(req)
  // Un bot rellena todos los campos: se responde "recibido" sin guardar nada.
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    res.status(202).json({ ok: true })
    return
  }
  if (body.consent !== true) throw new HttpError(400, 'Necesitamos su autorización para responderle')

  const name = text(body.name, 'Nombre', 120, 2)
  const address = email(body.email)
  const phone = optionalText(body.phone, 'Teléfono', 30) ?? null
  if (phone && !/^[\d\s+()-]{6,30}$/.test(phone)) throw new HttpError(400, 'Teléfono: solo números')
  const message = text(body.message, 'Mensaje', 2000)
  const businessType = optionalText(body.businessType, 'Tipo de negocio', 80) ?? null
  const offering = body.offering === undefined || body.offering === null ? null : oneOf(body.offering, OFFERINGS, 'Tipo de página')

  let tenantId: string | number | null = null
  if (body.tenantSlug !== undefined && body.tenantSlug !== null) {
    const tenant = await Tenant.findActiveBySlug(text(body.tenantSlug, 'Negocio', 63))
    if (!tenant) throw new HttpError(404, 'Negocio no encontrado')
    tenantId = tenant.id
  }

  const type = body.intent === 'purchase' ? 'purchase' : 'contact'
  if (type === 'purchase' && body.termsAccepted !== true) {
    throw new HttpError(400, 'Para contratar debe aceptar los términos y condiciones')
  }
  const privacyVersion = legalVersion(body.privacyVersion, 'Versión de la política')
  const termsVersion = type === 'purchase' || body.termsAccepted === true ? legalVersion(body.termsVersion, 'Versión de los términos') : null

  // La solicitud y la prueba del consentimiento (qué versión aceptó y cuándo, en la bitácora que no
  // se puede alterar) se guardan en una sola transacción: o quedan las dos o ninguna.
  const request = await audited(req, async (transaction) => {
    const created = await ClientRequest.create(
      { tenantId, type, name, email: address, phone, businessType, message, offering, source: 'web' },
      { transaction },
    )
    return {
      result: created,
      entry: {
        action: 'request.create',
        tenantId,
        entityType: 'client_request',
        entityId: created.id,
        metadata: { type, consent: true, privacyVersion, termsAccepted: type === 'purchase', termsVersion },
      },
    }
  })
  await recordRequestConsents(req, request, { privacyVersion, termsAccepted: body.termsAccepted === true, termsVersion })
  const trackingCode = trackingCodeFor(request.id)
  // Sin await: n8n se entera después; la respuesta no espera a la automatización.
  void notifyAutomation('request.created', { trackingCode, type, offering, tenantId, name, email: address, phone, businessType, message })
  res.status(201).json({ ok: true, trackingCode })
}

/**
 * POST /api/requests/track — seguimiento público de una solicitud con su código y el correo
 * con que se envió. Es POST para que el correo no quede en la URL ni en los registros.
 * Código falso, firma mala o correo distinto responden lo mismo (404) para no revelar nada.
 * Solo devuelve el estado y fechas: nunca notas internas, responsable ni datos de contacto.
 */
export async function trackRequest(req: Request, res: Response): Promise<void> {
  const body = bodyOf(req)
  const id = idFromTrackingCode(body.code)
  const address = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const request = id ? await ClientRequest.findByPk(id) : null
  if (!request || request.email !== address) throw new HttpError(404, 'No encontramos una solicitud con ese código y correo')
  res.json({
    code: trackingCodeFor(request.id),
    type: request.type,
    status: request.status,
    offering: request.offering,
    createdAt: request.createdAt,
    updatedAt: request.updatedAt,
  })
}
