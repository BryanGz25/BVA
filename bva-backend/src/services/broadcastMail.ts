import { Op, type WhereOptions } from 'sequelize'
import { Consent, EmailBroadcast, Subscription, Tenant, User } from '../models/index.js'
import type { Audience } from '../validators/analytics.js'
import { appUrl, sendMail } from './mailer.js'
import { logger } from '../utils/logger.js'
import { HttpError } from '../utils/httpError.js'

/** Tope por envío: Gmail admite unos 500 correos al día por cuenta. */
export const MAX_RECIPIENTS = 300
/** Pausa entre correos para no parecer correo masivo ante el proveedor. */
const PAUSE_MS = 250

export type Recipient = { email: string; name: string; tenant: string }

/** Empresas que cumplen los filtros (nunca la de BVA). */
async function audienceTenants(audience: Audience): Promise<Tenant[]> {
  const where: WhereOptions = {
    isPlatform: false,
    status: { [Op.in]: audience.tenantStatuses },
    ...(audience.industries.length ? { industry: { [Op.in]: audience.industries } } : {}),
    ...(audience.tenantIds.length ? { id: { [Op.in]: audience.tenantIds } } : {}),
  }
  const tenants = await Tenant.findAll({ where, attributes: ['id', 'name'], limit: 1000 })
  if (!audience.plans.length) return tenants
  const withPlan = await Subscription.findAll({
    where: { tenantId: { [Op.in]: tenants.map((t) => t.id) }, plan: { [Op.in]: audience.plans }, status: { [Op.ne]: 'cancelled' } },
    attributes: ['tenantId'],
  })
  const ids = new Set(withPlan.map((s) => String(s.tenantId)))
  return tenants.filter((t) => ids.has(String(t.id)))
}

/** Solo quien aceptó recibir publicidad (su último consentimiento de «marketing» dice que sí). */
async function acceptedMarketing(users: User[]): Promise<Set<string>> {
  const rows = await Consent.findAll({
    where: { subjectKind: 'user', document: 'marketing', subjectId: { [Op.in]: users.map((u) => u.id) } },
    order: [['createdAt', 'ASC'], ['id', 'ASC']],
    attributes: ['subjectId', 'accepted'],
  })
  const latest = new Map<string, boolean>()
  for (const row of rows) latest.set(String(row.subjectId), row.accepted)
  return new Set([...latest].filter(([, accepted]) => accepted).map(([id]) => id))
}

/**
 * Personas a las que va el correo: activas, con el rol elegido, en las empresas filtradas y sin
 * repetir correo. Si es publicidad, solo quien la autorizó (Ley 8968).
 */
export async function resolveRecipients(audience: Audience, purpose: 'service' | 'marketing'): Promise<{ tenants: number; recipients: Recipient[] }> {
  const tenants = await audienceTenants(audience)
  if (!tenants.length) return { tenants: 0, recipients: [] }
  const names = new Map(tenants.map((t) => [String(t.id), t.name]))
  let users = await User.findAll({
    where: { tenantId: { [Op.in]: tenants.map((t) => t.id) }, role: { [Op.in]: audience.roles }, status: 'active' },
    attributes: ['id', 'tenantId', 'email', 'fullName'],
    order: [['tenantId', 'ASC'], ['id', 'ASC']],
  })
  if (purpose === 'marketing') {
    const allowed = await acceptedMarketing(users)
    users = users.filter((u) => allowed.has(String(u.id)))
  }
  const seen = new Set<string>()
  const recipients: Recipient[] = []
  for (const u of users) {
    const email = u.email.trim().toLowerCase()
    if (seen.has(email)) continue
    seen.add(email)
    recipients.push({ email, name: u.fullName, tenant: names.get(String(u.tenantId)) ?? '' })
  }
  return { tenants: new Set(users.map((u) => String(u.tenantId))).size, recipients }
}

/**
 * Lista para enviar: alguien debe cumplir los filtros y no pasar del tope. Depende de los datos,
 * no del formato de la petición; por eso responde 422 (no se puede cumplir) y no 400.
 */
export async function sendableRecipients(audience: Audience, purpose: 'service' | 'marketing'): Promise<Recipient[]> {
  const { recipients } = await resolveRecipients(audience, purpose)
  if (!recipients.length) throw new HttpError(422, 'Nadie cumple esos filtros')
  if (recipients.length > MAX_RECIPIENTS) throw new HttpError(422, `Son ${recipients.length} personas; el máximo por envío es ${MAX_RECIPIENTS}. Afine los filtros.`)
  return recipients
}

/** {nombre} y {empresa} se cambian por los datos de cada persona; {sitio}, por la dirección de BVA. */
export const personalize = (template: string, r: Recipient) =>
  template
    .replace(/\{nombre\}/gi, r.name.split(' ')[0] || r.name)
    .replace(/\{empresa\}/gi, r.tenant)
    .replace(/\{sitio\}/gi, appUrl)

const MARKETING_NOTE = '\n\nRecibe este correo porque aceptó recibir novedades de BVA. Si ya no los quiere, responda a este correo y le damos de baja.'

/** Envía uno por uno y va guardando el avance. Nunca lanza: lo que falla queda contado. */
export async function deliverBroadcast(broadcast: EmailBroadcast, recipients: Recipient[], pauseMs = PAUSE_MS): Promise<void> {
  let sent = 0
  let failed = 0
  for (const r of recipients) {
    try {
      const body = personalize(broadcast.body, r) + (broadcast.purpose === 'marketing' ? MARKETING_NOTE : '')
      const ok = await sendMail({ to: r.email, subject: personalize(broadcast.subject, r), text: body })
      if (ok) sent++
      else failed++
    } catch {
      failed++
    }
    if (pauseMs) await new Promise((resolve) => setTimeout(resolve, pauseMs))
  }
  try {
    await broadcast.update({ sent, failed, status: sent === 0 && failed > 0 ? 'failed' : 'sent' })
  } catch (error) {
    logger.error('No se pudo guardar el resultado del envío', { broadcastId: broadcast.id, error: error instanceof Error ? error.message : String(error) })
  }
}
