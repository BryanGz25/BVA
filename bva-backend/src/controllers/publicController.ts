import type { Request, Response } from 'express'
import { Tenant } from '../models/index.js'
import { Campaign, ClientRequest, RequestMessage, TenantModule } from '../models/platform.js'
import { audited } from '../utils/audit.js'
import { assertCurrentLegal } from '../services/legalVersions.js'
import { HttpError } from '../utils/httpError.js'
import { skippedBody, validated } from '../middlewares/validateRequest.js'
import type { publicRequestSchema, trackMessageSchema, trackSchema } from '../validators/requests.js'
import { idFromTrackingCode, trackingCodeFor } from '../utils/trackingCode.js'
import { notifyAutomation } from '../utils/automation.js'
import { recordRequestConsents } from '../services/consents.js'
import { paymentStanding } from '../middlewares/requireActiveSubscription.js'

/**
 * GET /api/tenants/:slug/site — lo que la página de un cliente necesita para dibujarse:
 * su marca, los módulos habilitados y las promociones y campañas vigentes.
 * Las campañas solo salen si el super administrador activó el módulo "campaigns".
 */
export async function getSite(req: Request, res: Response): Promise<void> {
  const tenant = await Tenant.findActiveBySlug(req.params.slug)
  if (!tenant) throw new HttpError(404, 'Negocio no encontrado')
  // Pasados los días de gracia sin pagar, la página se apaga (igual que una empresa suspendida).
  if ((await paymentStanding(tenant.id)) === 'vencida') throw new HttpError(404, 'Negocio no encontrado')
  const modules = await TenantModule.enabledKeys(tenant.id)
  const campaigns = modules.includes('campaigns') ? await Campaign.visibleFor(tenant.id) : []
  res.set('Cache-Control', 'public, max-age=60')
  res.json({
    slug: tenant.slug,
    name: tenant.name,
    // Rubro (público): con él la página elige su plantilla de contenido.
    industry: tenant.industry,
    primaryColor: tenant.primaryColor,
    logoUrl: tenant.logoUrl,
    decor: tenant.decor,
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

/**
 * POST /api/requests — formulario de contacto público (de la web de BVA o de la de un cliente).
 * Pide consentimiento expreso (Ley 8968) y tiene un campo trampa `website` para bots.
 * Con `intent: "purchase"` (viene de armar una página) es una solicitud de compra y exige
 * aceptar los términos. Responde con el código para darle seguimiento en /seguimiento.
 */
export async function createRequest(req: Request, res: Response): Promise<void> {
  // Un bot rellena todos los campos: se responde "recibido" sin guardar nada.
  if (skippedBody(res)) {
    res.status(202).json({ ok: true })
    return
  }
  const { name, email: address, phone, message, businessType, offering, tenantSlug, intent: type, termsAccepted, privacyVersion, ...legal } =
    validated<typeof publicRequestSchema>(res)

  let tenantId: string | number | null = null
  if (tenantSlug !== null) {
    const tenant = await Tenant.findActiveBySlug(tenantSlug)
    if (!tenant) throw new HttpError(404, 'Negocio no encontrado')
    tenantId = tenant.id
  }

  const termsVersion = type === 'purchase' || termsAccepted ? legal.termsVersion : null
  // Se guarda la versión que vio la persona; si ya no rige, se pide recargar.
  await assertCurrentLegal({ terms: termsVersion, privacy: privacyVersion })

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
  await recordRequestConsents(req, request, { privacyVersion, termsAccepted, termsVersion })
  const trackingCode = trackingCodeFor(request.id)
  // Sin await: n8n se entera después; la respuesta no espera a la automatización.
  void notifyAutomation('request.created', { trackingCode, type, offering, tenantId, name, email: address, phone, businessType, message })
  res.status(201).json({ ok: true, trackingCode })
}

/**
 * POST /api/requests/track — seguimiento público de una solicitud con su código y el correo
 * con que se envió. Es POST para que el correo no quede en la URL ni en los registros.
 * Código falso, firma mala o correo distinto responden lo mismo (404) para no revelar nada.
 * Devuelve el estado, las fechas, el mensaje de la persona y la conversación con BVA: nunca notas
 * internas, responsable ni datos de contacto.
 */
export async function trackRequest(_req: Request, res: Response): Promise<void> {
  const { code, email: address } = validated<typeof trackSchema>(res)
  res.json(await trackedView(await findTracked(code, address)))
}

/** Máximo de mensajes que la persona puede dejar en una solicitud (frena el abuso del formulario). */
export const CLIENT_MESSAGE_LIMIT = 30

/** Estados en los que la conversación ya no recibe mensajes: se pide una solicitud nueva. */
const CLOSED_STATUSES: readonly string[] = ['lost', 'closed']

/**
 * POST /api/requests/track/messages — la persona agrega un mensaje a su solicitud con el mismo
 * código y correo del seguimiento. Llega al super administrador en el panel y a n8n.
 */
export async function addTrackedMessage(req: Request, res: Response): Promise<void> {
  const { code, email: address, body } = validated<typeof trackMessageSchema>(res)
  const request = await findTracked(code, address)
  if (CLOSED_STATUSES.includes(request.status)) throw new HttpError(409, 'Esta solicitud está cerrada. Envíe una nueva si necesita algo más.')
  const sent = await RequestMessage.count({ where: { requestId: request.id, sender: 'client' } })
  if (sent >= CLIENT_MESSAGE_LIMIT) throw new HttpError(429, 'Llegó al máximo de mensajes de esta solicitud. Escríbanos por correo o WhatsApp.')

  await audited(req, async (transaction) => {
    const created = await RequestMessage.create({ requestId: request.id, sender: 'client', body }, { transaction })
    // La solicitud sube en la bandeja: tiene novedades de la persona.
    request.changed('updatedAt', true)
    await request.save({ transaction })
    return {
      result: created,
      entry: { action: 'request.message.client', tenantId: request.tenantId, entityType: 'client_request', entityId: request.id, metadata: { messageId: created.id } },
    }
  })
  void notifyAutomation('request.message', { trackingCode: trackingCodeFor(request.id), tenantId: request.tenantId, name: request.name, email: request.email, message: body })
  res.status(201).json(await trackedView(request))
}

/** La solicitud del código si el correo coincide; si no, 404 sin decir cuál de los dos falló. */
async function findTracked(code: unknown, address: string): Promise<ClientRequest> {
  const id = idFromTrackingCode(code)
  const request = id ? await ClientRequest.findByPk(id) : null
  if (!request || request.email !== address) throw new HttpError(404, 'No encontramos una solicitud con ese código y correo')
  return request
}

/** Lo que ve la persona: su mensaje y la conversación con BVA, nunca notas internas ni quién respondió. */
async function trackedView(request: ClientRequest) {
  const messages = await RequestMessage.findAll({ where: { requestId: request.id }, order: [['id', 'ASC']] })
  return {
    code: trackingCodeFor(request.id),
    type: request.type,
    status: request.status,
    offering: request.offering,
    message: request.message,
    messages: messages.map((m) => ({ id: m.id, sender: m.sender, body: m.body, createdAt: m.createdAt })),
    createdAt: request.createdAt,
    updatedAt: request.updatedAt,
  }
}
